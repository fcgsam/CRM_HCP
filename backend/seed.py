"""Seed the database with sample HCPs for demo purposes."""
from app.database import SessionLocal, engine
from app.models import Base, HCP

Base.metadata.create_all(bind=engine)

HCPS = [
    {"name": "Dr. Sarah Mitchell", "specialty": "Oncology", "institution": "Memorial Cancer Center", "territory": "Northeast", "email": "s.mitchell@mcc.org", "npi_number": "1234567890"},
    {"name": "Dr. James Patel", "specialty": "Cardiology", "institution": "City Heart Institute", "territory": "Southeast", "email": "j.patel@chi.org", "npi_number": "2345678901"},
    {"name": "Dr. Emily Chen", "specialty": "Neurology", "institution": "Pacific Medical Group", "territory": "West", "email": "e.chen@pmg.org", "npi_number": "3456789012"},
    {"name": "Dr. Robert Williams", "specialty": "Endocrinology", "institution": "Midwest Diabetes Clinic", "territory": "Midwest", "email": "r.williams@mdc.org", "npi_number": "4567890123"},
    {"name": "Dr. Lisa Thompson", "specialty": "Rheumatology", "institution": "Advanced Arthritis Center", "territory": "Southwest", "email": "l.thompson@aac.org", "npi_number": "5678901234"},
]

db = SessionLocal()
try:
    existing = db.query(HCP).count()
    if existing == 0:
        for h in HCPS:
            db.add(HCP(**h))
        db.commit()
        print(f"Seeded {len(HCPS)} HCPs.")
    else:
        print(f"Database already has {existing} HCPs, skipping seed.")
finally:
    db.close()
