import json
from datetime import datetime
import random
import os

# Configuration
# The generated records are written to a staging file, never directly to the live
# database. Adding records to data/database.json alone would desynchronize the
# traditional store from the blockchain ledger and invalidate the speed comparison
# between the optimized and traditional verification algorithms.
#
# After generating, import them into both stores with:
#   node src/import.js staged_credentials.json
DB_FILENAME = "staged_credentials.json"
TARGET_TOTAL = 1000

# Expanded reference pools to support 1000+ unique name combinations without infinite loops
FIRST_NAMES = [
    "Maria Carmela", "Joshua David", "Juan Paolo", "Mark Anthony", "Princess Joy", 
    "Kevin Roy", "Camille Anne", "Christian Paul", "Bea Bianca", "Patricia Mae", 
    "Angelo Gabriel", "Nicole Denise", "John Paul", "Arnel Vincent", "Stephanie Rose", 
    "Kenneth James", "Alyssa Marie", "Jasmine Claire", "Renz Carlo", "Angelica Mae",
    "John Carlo", "Bea Lorraine", "Christian Dave", "Kyla Marie", "Vincent Paul",
    "Aaron", "Abigail", "Adrian", "Aileen", "Althea", "Andrew", "Bea", "Bianca",
    "Carlo", "Carla", "Cedric", "Chloe", "Daniel", "Danica", "Daryl", "Denise",
    "Dominic", "Elaine", "Elijah", "Eunice", "Francis", "Francine", "Gabriel",
    "Gail", "Gideon", "Giselle", "Hannah", "Harold", "Hazel", "Ian", "Irene"
]

LAST_NAMES = [
    "Reyes", "Mendoza", "Dela Cruz", "Santos", "Bautista", 
    "Villanueva", "Aquino", "Ramos", "Castro", "Navarro", 
    "Mercado", "Soriano", "Delos Santos", "Alcantara", "Tolentino", 
    "Fernandez", "Garcia", "Pascual", "Santiago", "Villalobos",
    "Macaraeg", "Salazar", "Enriquez", "Velasco", "Manalo",
    "Alvarez", "Aquino", "Bernardo", "Calderon", "Capulong", "Castillo",
    "Corpuz", "Dimaculangan", "Domingo", "Espinosa", "Evangelista",
    "Flores", "Francisco", "Ignacio", "Ladores", "Macapagal", "Magtibay",
    "Manansala", "Miranda", "Panganiban", "Pascua", "Perez", "Rivera",
    "Salonga", "Salvador", "Sanchez", "Tolentino", "Valdez", "Villanueva"
]

DEGREES = [
    ("Bachelor of Science in Computer Science", "CS"),
    ("Bachelor of Science in Information Technology", "IT"),
    ("Bachelor of Science in Business Administration", "BA"),
    ("Bachelor of Secondary Education", "ED"),
    ("Bachelor of Elementary Education", "ED"),
    ("Bachelor of Science in Criminology", "CR"),
    ("Bachelor of Arts in Communication", "CM"),
    ("Bachelor of Science in Psychology", "PY")
]

CREDENTIAL_TYPES = [
    "Bachelor of Science Diploma and Transcript of Records",
    "Bachelor of Science Diploma",
    "Diploma and Transcript of Records"
]

INSTITUTION = "Pamantasan ng Lungsod ng Muntinlupa"
GRADUATION_YEARS = [2024, 2025, 2026]

def calculate_honors_and_gpa():
    """Generates a realistic Philippine university GPA (1.00 - 3.00) and corresponding honors."""
    gpa_val = round(random.uniform(1.10, 2.50), 2)
    gpa_str = f"{gpa_val:.2f}"
    
    if gpa_val <= 1.20:
        honors = "Summa Cum Laude"
    elif gpa_val <= 1.45:
        honors = "Magna Cum Laude"
    elif gpa_val <= 1.75:
        honors = "Cum Laude"
    else:
        honors = "None"
        
    return gpa_str, honors

def load_database():
    if os.path.exists(DB_FILENAME):
        try:
            with open(DB_FILENAME, "r", encoding="utf-8") as f:
                return json.load(f)
        except json.JSONDecodeError:
            print("Warning: database.json was empty or corrupted. Starting fresh.")
    return []

def save_database(data):
    with open(DB_FILENAME, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

def main():
    database = load_database()
    current_count = len(database)

    if current_count >= TARGET_TOTAL:
        print(f"Staging file already has {current_count} items (target is {TARGET_TOTAL}). No new records needed.")
        return

    needed = TARGET_TOTAL - current_count
    print(f"Generating {needed} new sample credentials without duplicate names...")

    # Determine starting sequential index based on existing entries
    start_index = current_count + 1

    new_records = []
    for i in range(needed):
        seq_num = start_index + i
        deg_name, deg_code = random.choice(DEGREES)
        grad_year = random.choice(GRADUATION_YEARS)
        
        first_name = random.choice(FIRST_NAMES)
        last_name = random.choice(LAST_NAMES)
        student_name = f"{first_name} {last_name}"
        
        # Do not duplicate student names in the same batch
        while any(record["studentName"] == student_name for record in new_records):
            first_name = random.choice(FIRST_NAMES)
            last_name = random.choice(LAST_NAMES)
            student_name = f"{first_name} {last_name}"
        
        gpa, honors = calculate_honors_and_gpa()
        
        # Format matching your schema styles
        credential_id = f"PLMUN-{deg_code}-{grad_year}-{seq_num:04d}"
        student_id = f"{grad_year - 4}-PLMUN-{seq_num:05d}"
        cred_type = random.choice(CREDENTIAL_TYPES)
        
        record = {
            "credentialId": credential_id,
            "credentialType": cred_type,
            "degree": deg_name,
            "gpa": gpa,
            "graduationYear": grad_year,
            "honors": honors,
            "institution": INSTITUTION,
            "studentId": student_id,
            "studentName": student_name,
            "_createdAt": datetime.utcnow().isoformat() + "Z"
        }
        new_records.append(record)

    # Combine and save
    database.extend(new_records)
    save_database(database)

    print(f"Successfully wrote {DB_FILENAME}. Total staged records: {len(database)}")
    print("Import them into the blockchain and the traditional database with:")
    print(f"  node src/import.js {DB_FILENAME}")

if __name__ == "__main__":
    main()