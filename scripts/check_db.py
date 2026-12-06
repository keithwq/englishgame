import sqlite3
conn = sqlite3.connect("prisma/dev.db")
cur = conn.cursor()

cur.execute("SELECT c.code, c.title, COUNT(w.id) FROM Course c LEFT JOIN Word w ON w.courseId = c.id GROUP BY c.id ORDER BY c.sortOrder")
rows = cur.fetchall()
print("=== 每门课词数 ===")
total = 0
for code, title, cnt in rows:
    total += cnt
    print(f"  {cnt:>5}  |  {code:<14}  {title}")
print(f"  {'-'*30}")
print(f"  {total:>5}  |  TOTAL")

print("\n=== 高考 3 词样例 ===")
cur.execute("SELECT text, meaning FROM Word WHERE courseId = (SELECT id FROM Course WHERE code='high') LIMIT 3")
for t, m in cur.fetchall():
    print(f"  {t:12}  {m}")

print("\n=== PET 3 词样例 ===")
cur.execute("SELECT text, meaning FROM Word WHERE courseId = (SELECT id FROM Course WHERE code='pet') LIMIT 3")
for t, m in cur.fetchall():
    print(f"  {t:12}  {m}")

conn.close()
