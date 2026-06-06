import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.db import connection

def reset_db():
    with connection.cursor() as cursor:
        cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
        cursor.execute("SHOW TABLES;")
        tables = cursor.fetchall()
        for table in tables:
            print(f"Dropping table {table[0]}")
            cursor.execute(f"DROP TABLE IF EXISTS `{table[0]}`;")
        cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")
        print("All tables dropped successfully.")

if __name__ == '__main__':
    reset_db()
