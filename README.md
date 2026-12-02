# PAW

Aplicație web pentru rezolvarea și administrarea testelor de geografie, realizată cu **Spring Boot**, **React** și **PostgreSQL**.

## Cerințe
- Java 17+
- Node.js 18+
- PostgreSQL

## Pornirea proiectului

### 1. Baza de date
Creează o bază de date în PostgreSQL numită `geografie_db` și verifică datele de conectare în `backend/src/main/resources/application.properties`.

### 2. Backend (Spring Boot)
```bash
cd backend
.\mvnw.cmd spring-boot:run
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Conturi de test
- **Profesor:** `profesor` / `prof123`
- **Elev:** `elev` / `elev123`
