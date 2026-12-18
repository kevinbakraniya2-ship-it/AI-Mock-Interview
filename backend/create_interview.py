import getpass
import requests

base = "http://127.0.0.1:8000/api/v1/"
email = input("Email: ")
password = getpass.getpass("Password: ")

login = requests.post(base + "auth/login/", json={
    "email": email, "password": password
})
if not login.ok:
    print("Login failed:", login.text)
    raise SystemExit

headers = {"Authorization": f"Bearer {login.json()['access']}"}
resumes = requests.get(base + "resumes/", headers=headers).json()
resume = next((r for r in resumes if r["status"] == "complete"), None)

if not resume:
    print("Is account ke liye completed resume nahi mila.")
    raise SystemExit

response = requests.post(base + "interviews/", headers=headers, json={
    "resume_id": resume["id"],
    "role": "Frontend Developer",
    "difficulty": "intermediate",
    "question_count": 5,
})
print("HTTP:", response.status_code)
print(response.text)