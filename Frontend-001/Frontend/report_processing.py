import pandas as pd
import logging
from datetime import datetime
from typing import List, Optional
import re
from pandas.tseries.offsets import CustomBusinessDay

logging.basicConfig(level=logging.INFO)

HOLIDAYS = [
    datetime(2024, 1, 1), datetime(2024, 3, 21), datetime(2024, 3, 29),
    datetime(2024, 4, 1), datetime(2024, 4, 27), datetime(2024, 5, 1),
    datetime(2024, 6, 16), datetime(2024, 8, 9), datetime(2024, 9, 24),
    datetime(2024, 12, 16), datetime(2024, 12, 25), datetime(2024, 12, 26)
]

ASSIGNEE_GROUP_MAPPING = {
    'Appl:TSS Operational Support:OSS': 'TSS',
    'Appl:IN PPS:OSS': 'PPS',
    'Appl:IN TELECOMS:OSS': 'INT',
    'Appl:VAS Fusion:OSS': 'Eng Fusion',
    'Appl: NSD-BSS': 'SD-BSS',
    'Appl:VAS CUR: OSS': 'CUR',
    'Appl:VAS SMS:OSS': 'SMS',
    'Appl:VAS MMS:OSS': 'MMS',
    'Appl:VAS VOICE:OSS': 'VOICE',
}

CI_PATTERNS = {
    'general': [
        (r'\blbs\b', 'LBS'),
        (r'\bgmlc\b', 'LBS'),
        (r'\bpcm\b', 'PCM'),
        (r'\bussd\b', 'USSD'),
        (r'\bins\b', 'INS'),
        (r'\bpams\b.*\bvcl\b', 'PAMS VCL'),
        (r'\bpams\b', 'PAMS SA'),
        (r'\bvoms\b', 'VOMS'),
        (r'\bvoms\b.*\bvcl\b', 'VOMS VCL'),
        (r'\bbig data\b', 'Big Data'),
        (r'\bccs\b', 'CCSC'),
        (r'\bccs\b.*\bvcl\b', 'CCSC VCL'),
        (r'\bmyvodacom\b.*\bvcl\b', 'MyVodacom VCL'),
        (r'\bmyvodacom\b', 'MyVodacom SA'),
        (r'\bfusion vsa0\b', 'Fusion VSA0'),
        (r'\bmicroservice\b', 'Microservice'),
        (r'\bpsi server=', 'PSI Server'),
        (r'\bfusion\b', 'Fusion'),
        (r'\bfi-fusion\b', 'Fi-Fusion'),
        (r'\breboot\b', 'Reboot'),
        (r'\bpatch\b', 'Patch'),
        (r'\bdatabase\b', 'Database')
    ],
    'faults': [
        (r'\bpcm\b', 'PCM'),
        (r'\bins\b', 'INS'),
        (r'\bmyvodacom\b', 'MyVodacom SA'),
        (r'\bmyvodacom\b.*\bvcl\b', 'MyVodacom VCL'),
        (r'\bgmlc\b', 'LBS'),
        (r'\blbs\b', 'LBS'),
        (r'\bnstp\b', 'NSTP'),
        (r'\bussd\b', 'USSD'),
        (r'\bltpm\b', 'LTPM'),
        (r'\b125 dal\b', '125 DAL'),
        (r'\bjava vulnerabilities\b', 'Java Vulnerabilities'),
        (r'\bcritical patch\b', 'Critical Patch')
    ],
    'pps': [
        (r'\bsrs\b', 'SRS'),
        (r'\bpams\b', 'PAMS'),
        (r'\bvoms\b', 'VOMS'),
        (r'\bjava vulnerabilities\b', 'Java Vulnerabilities'),
        (r'\bcritical patch\b', 'Critical Patch')
    ],
    'engfusion': [
        (r'\bfusion nodes\b', 'Fusion Nodes'),
        (r'\bcur\b', 'CUR'),
        (r'\bhigh response times\b', 'High Response'),
        (r'\bairtime advance\b', 'Airtime Advance'),
        (r'\bbundle_manage\b', 'Bundle Manage'),
        (r'\bbalances\b', 'Balances')
    ],
    'sdbss': [
        (r'\bfw:\b', 'Fi-Fusion'),
        (r'\bfaith baleni\b', 'Fi-Fusion'),
        (r'\bivan dube\b', 'Fi-Fusion'),
        (r'\babsa\b', 'Fi-Fusion'),
        (r'\bnedbank\b', 'Fi-Fusion'),
        (r'\bstandard bank\b', 'Fi-Fusion'),
        (r'\bfusionfi\b', 'Fi-Fusion')
    ],
    'int': [
        (r'\bbig data\b', 'Big Data'),
        (r'\bcts\b', 'CTS'),
        (r'\bccsc\b', 'CCSC'),
        (r'\bcms\b', 'CMS SA'),
        (r'\bcms\b.*\bvcl\b', 'CMS VCL'),
        (r'\bccs\b.*\bvcl\b', 'CCSC VCL'),
        (r'\bjava vulnerabilities\b', 'Java Vulnerabilities'),
        (r'\bcritical patch\b', 'Critical Patch')
    ]
}

def change_assignee_group(assignee_group: str) -> str:
    return ASSIGNEE_GROUP_MAPPING.get(assignee_group, assignee_group)

def extract_ci_from_notes(notes: str) -> Optional[str]:
    if not notes:
        return None
    ci_match = re.search(r'node=([^\s,]+)', notes.lower())
    if ci_match:
        return ci_match.group(1)
    if 'fusion nodes' in notes.lower():
        ci_match = re.search(r'fusion nodes', notes.lower())
        return ci_match.group(0) if ci_match else None
    return None

def extract_ci_from_summary(summary: str) -> Optional[str]:
    if not summary or summary.lower() == 'task template - default (networks)':
        return None
    summary = summary.lower()
    for pattern, ci_value in CI_PATTERNS['general']:
        if re.search(pattern, summary):
            return ci_value
    return None

def extract_ci(pattern_list: List[tuple], notes: str, summary: str) -> Optional[str]:
    for pattern, ci_value in pattern_list:
        if re.search(pattern, notes.lower()) or re.search(pattern, summary.lower()):
            return ci_value
    return None

def update_ci_for_changes_and_alarms(row: pd.Series) -> Optional[str]:
    task_type = row.get('Task Type')
    assignee_group = row.get('Assignee Group')
    notes = row.get('Notes', '')
    summary = row.get('Summary', '')

    if task_type == 'Alarm':
        return extract_ci_from_notes(notes)
    elif task_type == 'Change':
        return extract_ci_from_summary(summary)
    elif assignee_group == 'TSS' and task_type in ['Faults', 'PBI', 'Work Order']:
        return extract_ci(CI_PATTERNS['faults'], notes, summary)
    elif assignee_group == 'PPS' and task_type in ['Faults', 'PBI', 'Work Order']:
        return extract_ci(CI_PATTERNS['pps'], notes, summary)
    elif assignee_group == 'INT' and task_type in ['Faults', 'PBI', 'Work Order']:
        return extract_ci(CI_PATTERNS['int'], notes, summary)
    elif assignee_group == 'SD-BSS' and task_type == 'Faults':
        return extract_ci(CI_PATTERNS['sdbss'], notes, summary)
    elif assignee_group in ['Eng Fusion', 'CUR'] and task_type in ['Faults', 'PBI', 'Work Order']:
        return extract_ci(CI_PATTERNS['engfusion'], notes, summary)
    
    return row.get('CI')

def networkdays(start_date: datetime, end_date: datetime, holidays: List[datetime] = HOLIDAYS) -> int:
    if pd.isnull(start_date) or pd.isnull(end_date):
        return 0
    bday = CustomBusinessDay(holidays=holidays)
    return pd.date_range(start=start_date, end=end_date, freq=bday).size

def calculate_hours(assign_time: datetime, closed_time: Optional[datetime], exclude_holidays: bool = True) -> float:
    if pd.isnull(assign_time):
        return 0
    end_time = closed_time if not pd.isnull(closed_time) else datetime.now()
    total_days = networkdays(assign_time, end_time) if exclude_holidays else (end_time - assign_time).days
    total_hours = total_days * 24 + (end_time - assign_time).seconds / 3600.0
    return total_hours

def calculate_actual_hours(row: pd.Series) -> float:
    assign_time = row.get('Assign Time')
    closed_time = row.get('Closed Date')
    task_type = row.get('Task Type')
    if task_type == "Alarm":
        return calculate_hours(assign_time, closed_time, exclude_holidays=False)
    elif task_type in ["Faults", "Security"]:
        return calculate_hours(assign_time, closed_time)
    return 0

def calculate_hours_for_change(row: pd.Series) -> float:
    scheduled_start = row.get('Scheduled Start Date')
    scheduled_end = row.get('Scheduled End Date')
    if pd.isnull(scheduled_start):
        return 0
    return calculate_hours(scheduled_start, scheduled_end)

def calculate_actual_hours_for_change(row: pd.Series) -> float:
    scheduled_start = row.get('Scheduled Start Date')
    closed_time = row.get('Closed Date')
    if pd.isnull(scheduled_start):
        return 0
    return calculate_hours(scheduled_start, closed_time)

def identify_task_type(row: pd.Series) -> str:
    notes = row['Notes'].lower() if pd.notnull(row['Notes']) else ''
    request_id = row['Request ID'].lower() if pd.notnull(row['Request ID']) else ''
    if 'node=' in notes or 'monitoring alert' in notes or 'app=' in notes and request_id.startswith("inc"):
        return 'Alarm'
    elif 'fw:' in notes:
        return 'Faults'
    elif 'reset password' in notes or 'create user' in notes:
        return 'Security'
    elif 'crq' in request_id:
        return 'Change'
    elif 'wo0n' in request_id:
        return 'Work Order'
    elif 'pbi' in request_id:
        return 'PBI'
    else:
        return "Faults"

def delete_all_the_cancelled(df: pd.DataFrame) -> pd.DataFrame:
    try:
        if 'Status Reason' in df.columns:
            df['Status Reason'] = df['Status Reason'].str.lower()
            df = df[~df['Status Reason'].isin(['cancelled', 'rollback'])]
        elif 'Summary' in df.columns:
            df['Summary'] = df['Summary'].str.lower()
            df = df[~df['Summary'].isin(['task template  - default (networks)'])]
        else:
            logging.warning("'Status Reason' column not found in DataFrame")
            logging.warning("'Summary' column not found in DataFrame")
        return df
    except Exception as e:
        logging.error(f"Error in delete_all_the_cancelled: {e}")
        raise

def filling_in_call_status(row: pd.Series) -> Optional[str]:
    task_type = row.get('Task Type')
    actual_hours_inc = row.get('Actual Number of Hours', 0)
    actual_hours_for_change = row.get('Actual Hours for Change', 0)
    calculated_change_hours = row.get('Calculated Change Hours', 0)

    if task_type in ['Alarm', 'Faults', 'Security']:
        if actual_hours_inc < 22:
            return "Within SLA"
        elif 22 <= actual_hours_inc <= 24:
            return "Nearing SLA"
        else:
            return "Breached SLA"
    elif task_type == "Change":
        return "Breached SLA" if actual_hours_for_change > calculated_change_hours else "Within SLA"
    return None

def calculate_days_open(df: pd.DataFrame) -> pd.DataFrame:
    mask = df['Task Type'].isin(['PBI', 'Work Order'])
    df.loc[mask & df['Closed Date'].notna(), 'Days Open'] = (df.loc[mask & df['Closed Date'].notna(), 'Closed Date'] - df.loc[mask & df['Closed Date'].notna(), 'Assign Time']).dt.days
    df.loc[mask & df['Closed Date'].isna(), 'Days Open'] = (datetime.now() - df.loc[mask & df['Closed Date'].isna(), 'Assign Time']).dt.days
    return df

def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    try:
        logging.info(f"DataFrame columns: {df.columns.tolist()}")
        df = delete_all_the_cancelled(df)
        logging.info("Deleted all cancelled tasks")

        datetime_columns = ['Create Date', 'Assign Time', 'Closed Date', 'Scheduled Start Date', 'Scheduled End Date']
        for col in datetime_columns:
            if col in df.columns:
                df[col] = pd.to_datetime(df[col], errors='coerce')
                logging.info(f"Converted column {col} to datetime")

        if 'Scheduled End Date' in df.columns:
            df['Scheduled End Date'] += pd.Timedelta(minutes=30)
            logging.info("Added 30 minutes to Scheduled End Date")

        df['Task Type'] = df.apply(identify_task_type, axis=1)
        logging.info("Identified Task Type for all rows")

        df['CI'] = df.apply(update_ci_for_changes_and_alarms, axis=1)
        logging.info("Updated CI for changes and alarms")

        df['Assignee Group'] = df['Assignee Group'].apply(change_assignee_group)
        logging.info("Changed Assignee Group")

        df['Actual Number of Hours'] = df.apply(calculate_actual_hours, axis=1)
        logging.info("Calculated Actual Number of Hours")

        df['Calculated Change Hours'] = df.apply(calculate_hours_for_change, axis=1)
        logging.info("Calculated Change Hours")

        df['Actual Hours for Change'] = df.apply(calculate_actual_hours_for_change, axis=1)
        logging.info("Calculated Actual Hours for Change")

        df['Call Status'] = df.apply(filling_in_call_status, axis=1)
        logging.info("Filled in Call Status")

        df = calculate_days_open(df)
        logging.info("Calculated Days Open for PBIs and Work Orders")

        return df
    except Exception as e:
        logging.error(f"Error in clean_data: {e}")
        raise

def process_report(df: pd.DataFrame) -> Optional[pd.DataFrame]:
    logging.info("Starting report processing")
    try:
        processed_df = clean_data(df)
        logging.info("Report processing completed successfully")
        return processed_df
    except Exception as e:
        logging.error(f"Error in process_report: {e}")
        return None

def generate_chart_data(data):
    try:
        # Convert date columns to datetime
        logging.debug("Converting date columns to datetime")
        data['Create Date'] = pd.to_datetime(data['Create Date'])
        data['Assign Time'] = pd.to_datetime(data['Assign Time'])
        data['Closed Date'] = pd.to_datetime(data['Closed Date'])

        # Filter out closed tasks to calculate durations
        logging.debug("Calculating task durations")
        data['Duration (days)'] = (data['Closed Date'] - data['Create Date']).dt.total_seconds() / (24 * 3600)
        closed_tasks_duration = data.dropna(subset=['Duration (days)'])

        # Generate monthly trends
        logging.debug("Generating monthly trends")
        monthly_creation_trend = data['Create Date'].groupby(data['Create Date'].dt.to_period('M')).count()
        monthly_creation_trend.index = monthly_creation_trend.index.astype(str)
        monthly_creation_trend = monthly_creation_trend.to_dict()

        monthly_assignment_trend = data['Assign Time'].groupby(data['Assign Time'].dt.to_period('M')).count()
        monthly_assignment_trend.index = monthly_assignment_trend.index.astype(str)
        monthly_assignment_trend = monthly_assignment_trend.to_dict()

        monthly_closure_trend = data['Closed Date'].groupby(data['Closed Date'].dt.to_period('M')).count()
        monthly_closure_trend.index = monthly_closure_trend.index.astype(str)
        monthly_closure_trend = monthly_closure_trend.to_dict()

        # Task closure by priority
        logging.debug("Calculating task closure by priority")
        closed_tasks_by_priority = closed_tasks_duration['Priority'].value_counts(normalize=True).mul(100).round(1).to_dict()
        total_tasks_by_priority = data['Priority'].value_counts(normalize=True).mul(100).round(1).to_dict()

        # Backlog analysis
        logging.debug("Performing backlog analysis")
        backlog_tasks = data[~data['Status'].str.contains('Closed', na=False)]
        backlog_by_priority = backlog_tasks['Priority'].value_counts(normalize=True).mul(100).round(1).to_dict()
        backlog_by_assignee_group = backlog_tasks['Assignee Group'].value_counts(normalize=True).mul(100).round(1).to_dict()
        backlog_by_status = backlog_tasks['Status'].value_counts(normalize=True).mul(100).round(1).to_dict()

        # Average task duration by assignee group
        logging.debug("Calculating average task duration by assignee group")
        avg_duration_by_assignee_group = closed_tasks_duration.groupby('Assignee Group')['Duration (days)'].mean().round(1).to_dict()

        return {
            'monthly_creation_trend': monthly_creation_trend,
            'monthly_assignment_trend': monthly_assignment_trend,
            'monthly_closure_trend': monthly_closure_trend,
            'closed_tasks_by_priority': closed_tasks_by_priority,
            'total_tasks_by_priority': total_tasks_by_priority,
            'backlog_by_priority': backlog_by_priority,
            'backlog_by_assignee_group': backlog_by_assignee_group,
            'backlog_by_status': backlog_by_status,
            'avg_duration_by_assignee_group': avg_duration_by_assignee_group
        }
    except Exception as e:
        logging.error(f"Error generating chart data: {e}")
        raise

if __name__ == '__main__':
    print("This script is intended to be used as a module.")
