
import sqlite3
from database import DB_PATH

with sqlite3.connect(DB_PATH) as conn:
    conn.row_factory = sqlite3.Row

    students = conn.execute("""
        SELECT id, name, email, faculty_id
        FROM users
        WHERE role = 'student'
        ORDER BY name
    """).fetchall()

    for student in students:
        print(dict(student))
