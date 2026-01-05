import pandas as pd

def generate_visual_report(df):
    # Prepare the chart data
    chart_data = {}

    # Monthly Creation Trend
    monthly_creation_trend = df['Create Date'].groupby(df['Create Date'].dt.to_period('M')).count()
    chart_data['monthly_creation_trend'] = monthly_creation_trend.to_timestamp().strftime('%Y-%m').tolist()

    # Monthly Assignment Trend
    monthly_assignment_trend = df['Assign Time'].groupby(df['Assign Time'].dt.to_period('M')).count()
    chart_data['monthly_assignment_trend'] = monthly_assignment_trend.to_timestamp().strftime('%Y-%m').tolist()

    # Monthly Closure Trend
    monthly_closure_trend = df['Closed Date'].groupby(df['Closed Date'].dt.to_period('M')).count()
    chart_data['monthly_closure_trend'] = monthly_closure_trend.to_timestamp().strftime('%Y-%m').tolist()

    # Task Closure by Priority
    closed_tasks_by_priority = df['Priority'].value_counts(normalize=True) * 100
    chart_data['closed_tasks_by_priority'] = closed_tasks_by_priority.to_dict()
    total_tasks_by_priority = df['Priority'].value_counts(normalize=True) * 100
    chart_data['total_tasks_by_priority'] = total_tasks_by_priority.to_dict()

    # Backlog by Priority
    backlog_tasks = df[~df['Status'].str.contains('Closed', na=False)]
    backlog_by_priority = backlog_tasks['Priority'].value_counts(normalize=True) * 100
    chart_data['backlog_by_priority'] = backlog_by_priority.to_dict()

    # Backlog by Assignee Group
    backlog_by_assignee_group = backlog_tasks['Assignee Group'].value_counts(normalize=True) * 100
    chart_data['backlog_by_assignee_group'] = backlog_by_assignee_group.to_dict()

    # Backlog by Status
    backlog_by_status = backlog_tasks['Status'].value_counts(normalize=True) * 100
    chart_data['backlog_by_status'] = backlog_by_status.to_dict()

    # Average Task Duration by Assignee Group
    avg_duration_by_assignee_group = df.groupby('Assignee Group')['Duration (days)'].mean()
    chart_data['avg_duration_by_assignee_group'] = avg_duration_by_assignee_group.to_dict()

    return chart_data
