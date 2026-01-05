#!/usr/bin/env python3
import re
import os
import json
import logging
import smtplib
import socket
from datetime import datetime
from email.message import EmailMessage
from typing import Dict, List

# Load configuration
CONFIG_PATH = os.path.join(os.path.dirname(__file__), 'config.json')
try:
    with open(CONFIG_PATH, 'r') as f:
        config = json.load(f)
except Exception as e:
    print(f"Failed to load configuration: {e}")
    exit(1)

# Extract config values
ALLOWED_USERNAMES  = set(config.get('allowed_usernames', []))
EMAIL_RECIPIENTS   = config.get('email_recipients', [])
SMTP_CONFIG        = config.get('smtp', {})
REF_PATTERNS       = config.get('ref_patterns', {})
REF_PROMPTS        = config.get('ref_prompts', {})
DATA_FILE          = config.get('data_file', 'system.json')

# Sanity-check recipients
if not isinstance(EMAIL_RECIPIENTS, list):
    EMAIL_RECIPIENTS = [EMAIL_RECIPIENTS]

# Logging setup
logger = logging.getLogger('NodeMaintenanceTool')
logger.setLevel(logging.DEBUG)
formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')

info_handler = logging.FileHandler(config['log_files']['info'])
info_handler.setLevel(logging.INFO)
info_handler.setFormatter(formatter)

error_handler = logging.FileHandler(config['log_files']['error'])
error_handler.setLevel(logging.ERROR)
error_handler.setFormatter(formatter)

console_handler = logging.StreamHandler()
console_handler.setLevel(logging.WARNING)
console_handler.setFormatter(formatter)

logger.addHandler(info_handler)
logger.addHandler(error_handler)
logger.addHandler(console_handler)


def ask_choice(prompt: str, choices: Dict[str, str]) -> str:
    """Prompt the user until they pick a valid option."""
    while True:
        resp = input(prompt).strip()
        if resp in choices:
            return choices[resp]
        logger.error("Invalid choice. Please try again.")


def validate_username(username: str) -> bool:
    if username.lower() in ALLOWED_USERNAMES:
        logger.info(f"Authenticated user: {username}")
        return True
    logger.error(f"Unauthorized user attempt: {username}")
    return False


def validate_reference(ref: str, ref_type: str) -> bool:
    pattern = REF_PATTERNS.get(ref_type)
    if pattern and re.match(pattern, ref):
        logger.info(f"Valid {ref_type} reference: {ref}")
        return True
    logger.error(f"Invalid {ref_type} reference: {ref}")
    return False


def load_data(file_path: str) -> Dict:
    try:
        with open(file_path, 'r') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error loading data file {file_path}: {e}")
        return {}


def check_system(data: Dict, system: str, location: str) -> List[str]:
    if system in data and location in data[system]:
        return [entry['Hostname'] for entry in data[system][location]]
    logger.error(f"No such system/location: {system}/{location}")
    return []


def create_email_content(op: str, nodes: List[str], ref: str) -> (str, str): # type: ignore
    ts = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    label = 'Maintenance' if op == 'maintenance' else 'Maintenance Complete'
    subject = f"Ref: {ref} - {label}: Nodes {op}"
    body = (
        f"Hi Netcool Team,\n\n"
        f"Please {op} the following nodes for monitoring:\n\n"
        + "\n".join(f"- {n}" for n in nodes)
        + f"\n\nTime: {ts}"
    )
    return subject, body


def send_email(smtp_conf: Dict, recipients: List[str], subject: str, body: str) -> bool:
    msg = EmailMessage()
    # Determine envelope-from
    from_addr = smtp_conf.get('from_address') or \
                f"{socket.gethostname()}@{socket.getfqdn().split('.',1)[1]}"
    msg['From']    = from_addr
    msg['To']      = ", ".join(recipients)
    msg['Subject'] = subject
    msg.set_content(body)

    try:
        with smtplib.SMTP(smtp_conf['host'], smtp_conf['port'], timeout=10) as smtp:
            # No TLS, no login for local MTA
            smtp.send_message(msg)
        logger.info("Email sent via local MTA.")
        return True
    except Exception as e:
        logger.error(f"Local send failed: {e}")
        return False


def main():
    try:
        # Username
        user = input("Enter your username: \n").strip()
        if not validate_username(user):
            print("Access denied.")
            return

        # Work type
        wt = ask_choice(
            "Are you working on a Work Order (1) or Change Request (2)? \n",
            {"1": "WO", "2": "CRQ"}
        )

        # Reference
        ref = input(REF_PROMPTS[wt]).strip()
        if not validate_reference(ref, wt):
            print("Invalid reference format.")
            return

        # Maintenance type
        op = ask_choice(
            "Are you doing Maintenance (1) or Unmaintenance (2)? \n",
            {"1": "maintenance", "2": "unmaintenance"}
        )

        # Node selection
        mode = ask_choice(
            "\nAre you working per node (1) or per site (2)? \n",
            {"1": "node", "2": "site"}
        )
        if mode == 'site':
            sys_name = input("Enter the system name: \n").strip()
            loc = input("Enter the location: \n").strip()
            data = load_data(DATA_FILE)
            nodes = check_system(data, sys_name, loc)
        else:
            print("🔹 Provide node names (type 'done' to finish):\n")
            nodes = []
            while True:
                n = input("> ").strip()
                if n.lower() == 'done':
                    break
                if n:
                    nodes.append(n)

        if not nodes:
            print("No nodes provided. Exiting.")
            return

        # Confirm
        print(f"\nNodes to {op}:")
        for n in nodes:
            print(f"  - {n}")
        if input("\nProceed? (yes/no): \n").strip().lower() != 'yes':
            print("Operation canceled.")
            return

        # Send the email
        subj, body = create_email_content(op, nodes, ref)
        if send_email(SMTP_CONFIG, EMAIL_RECIPIENTS, subj, body):
            print(" Email sent successfully.")
        else:
            print(" Failed to send email.")

    except Exception as e:
        logger.error(f"Script terminated due to error: {e}")
        print(f" Script terminated: {e}")


if __name__ == '__main__':
    main()
