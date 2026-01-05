import os

# Upload folder path
UPLOAD_FOLDER = os.path.join(os.getcwd(), 'uploads')
CLEANED_DATA_FOLDER = os.path.join(os.getcwd(), 'cleaned_data')

# Allowed file extensions
ALLOWED_EXTENSIONS = {'csv', 'xlsx'}

# Maximum content length for file uploads (16 MB)
MAX_CONTENT_LENGTH = 16 * 1024 * 1024

# Interval for cleaning up old files (in days)
CLEANUP_INTERVAL_DAYS = 7
