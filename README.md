# Smart Utility Monitoring System

A web-based application designed to simplify utility complaint management, outage tracking, and maintenance team coordination.

## Project Overview

The Smart Utility Monitoring System helps users report utility-related complaints and enables administrators to manage complaints, assign maintenance teams, and monitor complaint progress through a centralized platform.

## Key Features

- User registration and login
- Role-based access for Users, Admins, and Maintenance Teams
- Complaint submission and management
- Complaint search and tracking
- Maintenance team creation and management
- Complaint assignment to maintenance teams
- Outage monitoring
- Dashboard with complaint and maintenance information
- Session-based authentication

## Technology Stack

**Frontend**
- HTML
- CSS
- JavaScript

**Backend**
- Java
- Spring Boot
- Spring Data JPA
- Hibernate

**Database**
- MySQL

**Development Tools**
- Visual Studio Code
- Maven
- Git and GitHub

## Project Structure

```text
utility-monitor/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── admin.html
│   ├── team-dashboard.html
│   ├── CSS files
│   └── JavaScript files
├── src/
│   ├── main/
│   │   ├── java/
│   │   └── resources/
│   └── test/
├── pom.xml
├── mvnw
├── mvnw.cmd
└── .gitignore
```

## Setup and Installation

### 1. Clone the Repository

```bash
git clone https://github.com/thinekamathi/Smart-Utility-Monitoring-System.git
```

### 2. Create the Database

Create a MySQL database:

```sql
CREATE DATABASE utility_monitor;
```

### 3. Configure Database Credentials

Configure the following environment variables:

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`

Do not store actual database passwords in source code.

### 4. Run the Backend

Open the project root folder in the terminal and execute:

```bash
.\mvnw.cmd spring-boot:run
```

Backend runs at:

`http://localhost:8080`

### 5. Run the Frontend

Open the `frontend/index.html` file using VS Code Live Server.

Frontend runs at:

`http://127.0.0.1:5500`

## Repository

GitHub: https://github.com/thinekamathi/Smart-Utility-Monitoring-System

## Author

**Thineka M**

