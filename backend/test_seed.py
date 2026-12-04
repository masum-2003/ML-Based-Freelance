import httpx

# Test buyer login
r = httpx.post("http://localhost:8000/auth/login", json={"email": "buyer@now.com", "password": "password123"})
print(f"Buyer login: {r.status_code}")
if r.status_code == 200:
    d = r.json()
    print(f"  User: {d['user']['name']} ({d['user']['role']})")

# Test freelancer login
r = httpx.post("http://localhost:8000/auth/login", json={"email": "freelancer@now.com", "password": "password123"})
print(f"Freelancer login: {r.status_code}")
if r.status_code == 200:
    d = r.json()
    print(f"  User: {d['user']['name']} ({d['user']['role']})")
    print(f"  Phone: {d['user'].get('phone_number')}")

# Test gigs have cloudinary URLs
r = httpx.get("http://localhost:8000/gigs/")
print(f"\nGigs: {r.status_code} ({len(r.json())} gigs)")
if r.status_code == 200:
    for g in r.json()[:2]:
        print(f"  {g['title']}: {g['image_path'][:60]}...")

# Test jobs
r = httpx.get("http://localhost:8000/jobs/")
print(f"\nJobs: {r.status_code} ({len(r.json())} jobs)")
