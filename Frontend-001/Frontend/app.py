from flask import Flask, request, jsonify, render_template, send_file
import os
import pandas as pd
import logging
import io
import uuid
from werkzeug.utils import secure_filename
from report_processing import clean_data, generate_chart_data
from report_analysis import generate_visual_report

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['ALLOWED_EXTENSIONS'] = {'csv', 'xlsx'}
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB limit

logging.basicConfig(level=logging.DEBUG, format='%(asctime)s - %(levelname)s - %(message)s')

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file part'})
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'success': False, 'message': 'No selected file'})

    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        unique_filename = str(uuid.uuid4()) + "_" + filename
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        try:
            file.save(file_path)
        except Exception as e:
            logging.error(f'Error saving file: {e}')
            return jsonify({'success': False, 'message': 'Error saving file'})

        try:
            data = pd.read_excel(file_path)
        except Exception as e:
            logging.error(f'Error processing file: {e}')
            return jsonify({'success': False, 'message': 'Error processing file'})

        table_data = data.astype(str).to_dict(orient='records')
        columns = data.columns.tolist()

        return jsonify({
            'success': True,
            'message': 'File successfully uploaded.',
            'data': table_data,
            'columns': columns,
            'file_path': file_path
        })
    else:
        return jsonify({'success': False, 'message': 'Unsupported file format'})

@app.route('/clean-data', methods=['POST'])
def clean_data_endpoint():
    data = request.get_json().get('data')
    file_path = request.get_json().get('file_path')
    if not data:
        return jsonify({'success': False, 'message': 'No data provided'})

    try:
        df = pd.DataFrame(data)
        cleaned_data = clean_data(df)
    except Exception as e:
        logging.error(f'Error cleaning data: {e}')
        return jsonify({'success': False, 'message': 'Error cleaning data'})

    table_data = cleaned_data.astype(str).to_dict(orient='records')
    columns = cleaned_data.columns.tolist()

    return jsonify({
        'success': True,
        'message': 'Data cleaned successfully.',
        'data': table_data,
        'columns': columns,
        'file_path': file_path
    })

@app.route('/analyze-data', methods=['POST'])
def analyze_data():
    try:
        data = request.get_json().get('data')
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'})
        df = pd.DataFrame(data)
        chart_data = generate_chart_data(df)
        return jsonify({'success': True, 'data': chart_data})
    except Exception as e:
        logging.error(f'Exception in analyze_data: {e}')
        return jsonify({'success': False, 'message': 'Error analyzing data'})

@app.route('/download-displayed-data', methods=['POST'])
def download_displayed_data():
    try:
        data = request.get_json().get('data')
        if not data:
            raise ValueError('No data provided')

        df = pd.DataFrame(data)
        csv_buffer = io.StringIO()
        df.to_csv(csv_buffer, index=False)
        csv_buffer.seek(0)

        return send_file(io.BytesIO(csv_buffer.getvalue().encode()), mimetype='text/csv',
                         attachment_filename='displayed_data.csv', as_attachment=True)
    except ValueError as ve:
        logging.error(f'ValueError in download_displayed_data: {ve}')
        return jsonify({'success': False, 'message': str(ve)})
    except Exception as e:
        logging.error(f'Exception in download_displayed_data: {e}')
        return jsonify({'success': False, 'message': 'Error downloading data'})

@app.route('/daily-report')
def daily_report():
    return render_template('daily_report.html')

if __name__ == '__main__':
    app.run(debug=True)
