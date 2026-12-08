# 🎬 StreamSphere — AI-Powered OTT & Cinema Intelligence Platform

> Beyond Streaming. Discover Smarter.

![Java](https://img.shields.io/badge/Java-21-orange?style=for-the-badge&logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-Backend-green?style=for-the-badge&logo=springboot)
![React](https://img.shields.io/badge/React-Frontend-blue?style=for-the-badge&logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?style=for-the-badge&logo=postgresql)
![Spring Security](https://img.shields.io/badge/Spring_Security-Security-green?style=for-the-badge&logo=springsecurity)
![JWT](https://img.shields.io/badge/JWT-Authentication-black?style=for-the-badge&logo=jsonwebtokens)
![AI](https://img.shields.io/badge/Generative_AI-Integration-purple?style=for-the-badge)
![TMDB](https://img.shields.io/badge/TMDB-API-01B4E4?style=for-the-badge)

---

## 📖 Overview

StreamSphere is an AI-assisted full-stack OTT and cinema
intelligence platform designed to simplify how users discover,
explore, and select movies and web series.

Unlike conventional OTT interfaces that primarily focus on
content browsing, StreamSphere combines conversational AI,
actor-centric filmography exploration, spoiler-free content
insights, and region-specific legal streaming discovery
within a unified platform.

The application uses Java and Spring Boot for backend
development, React.js for the frontend, PostgreSQL for
persistent data storage, and Spring Security for
authentication and authorization.

StreamSphere aims to provide an intelligent, personalized,
and user-friendly entertainment discovery experience.

---

## 🎯 Project Objectives

- Simplify movie and web series discovery.
- Provide intelligent AI-assisted content recommendations.
- Enable actor-based filmography exploration.
- Help users make informed viewing decisions.
- Discover legitimate streaming platforms.
- Support multilingual entertainment content.
- Provide personalized watchlist management.
- Implement secure authentication and account recovery.
- Demonstrate practical full-stack software development.

---

## 💡 Problem Statement

With the increasing number of OTT platforms and entertainment
titles, users often face difficulties in deciding what to watch
and where to watch it.

Common challenges include:

- Spending excessive time searching for suitable content.
- Receiving irrelevant or repetitive recommendations.
- Difficulty finding movies featuring specific actors.
- Uncertainty about whether a movie suits personal preferences.
- Accidentally encountering spoilers while reading reviews.
- Difficulty identifying legitimate streaming providers.
- Fragmented entertainment discovery across multiple platforms.

StreamSphere addresses these challenges by integrating
content discovery, AI-assisted recommendations, actor
filmographies, spoiler-free insights, and streaming
availability into a single application.

---

## ✨ Key Features

### 🏠 1. Intelligent Home Dashboard

A centralized entertainment discovery interface featuring:

- Featured movies and web series.
- Trending entertainment content.
- Popular and top-rated titles.
- Regional and multilingual content.
- Interactive content cards.
- Movie trailers and detailed information.
- Quick access to personalized watchlists.

### 🎥 2. Movie Discovery

Explore movies across different languages, genres,
and release years.

Features:

- Movie search.
- Genre-based discovery.
- Language-based filtering.
- Movie posters and descriptions.
- Release information.
- Ratings and cast details.
- Trailer discovery.
- Streaming availability information.

### 📺 3. Web Series Discovery

A dedicated section for discovering web series.

Features:

- Multilingual web series catalogue.
- Series information.
- Genre and language-based discovery.
- Cast and ratings.
- Season and episode information where available.
- Trailer and streaming provider discovery.

### 🤖 4. Sphere AI — Intelligent Cinema Assistant

Sphere AI is the conversational recommendation module
of StreamSphere.

It enables users to discover entertainment content
through natural-language queries rather than relying
entirely on traditional search filters.

Example queries:

- Suggest some Bollywood comedy movies.
- Recommend emotional movies with a good storyline.
- Show me South Indian action thrillers.
- Suggest family-friendly web series.
- Recommend movies featuring Shah Rukh Khan.
- Suggest Hindi movies for the weekend.

Core capabilities:

- Natural-language content discovery.
- Genre-based recommendations.
- Language-based recommendations.
- Actor-based recommendations.
- Preference-oriented suggestions.
- AI-assisted recommendation explanations.
- Conversational entertainment discovery.

Sphere AI is designed to ground recommendations in
available catalogue information rather than inventing
movie titles or streaming availability.

### 🌟 5. Sphere Cast — Actor-Centric Filmography

Sphere Cast provides an alternative approach to
entertainment discovery through actor-based exploration.

Instead of searching for individual movie titles,
users can search for their favourite actors and
explore their associated filmographies.

Example:

Search: Salman Khan

Explore:

- Actor information.
- Associated movies.
- Associated web series, where available.
- Movie posters.
- Release dates.
- Ratings and content information.

Core capabilities:

- Actor search.
- Dynamic filmography retrieval.
- Actor profile information.
- Movie and web series associations.
- External movie metadata integration.

Filmography coverage depends on the availability
and completeness of catalogue and external API data.

### 🧠 6. Sphere Verdict — Spoiler-Free Cinema Intelligence

Sphere Verdict helps users make informed viewing
decisions without revealing important plot details.

The module is designed to provide:

- Spoiler-free content summaries.
- Genre and tone information.
- General audience suitability.
- Reasons to consider watching a title.
- Content characteristics.
- AI-assisted viewing insights.

Sphere Verdict focuses on helping users understand
whether a movie or web series matches their interests.

AI-generated insights are informational and may not
represent verified professional reviews.

### 🔗 7. Sphere Connect — Legal Streaming Discovery

Sphere Connect helps users discover legitimate
platforms where movies and web series may be available.

Core capabilities:

- Region-specific streaming discovery.
- Streaming provider information.
- Subscription availability.
- Rental and purchase information where available.
- Official trailer discovery.
- External provider navigation.

Availability information depends on the selected region
and the external data provider.

StreamSphere does not claim ownership of third-party
movies or web series and does not provide unauthorized
copyrighted content.

### ❤️ 8. Personalized Watchlist

Users can save movies and web series for future viewing.

Features:

- Add content to a watchlist.
- Remove saved content.
- View personalized saved titles.
- Maintain account-specific watchlist data.
- Access saved content after authentication.

### 🔐 9. Authentication and Authorization

StreamSphere uses Spring Security and JWT-based
authentication to manage application access.

Security features:

- User registration.
- User login.
- JWT-based authentication.
- BCrypt password hashing.
- Role-based authorization.
- Protected API endpoints.
- User-specific data access.
- Administrator-level access control.

### 🔑 10. Admin-Assisted Password Recovery

StreamSphere includes an account recovery workflow
based on two security questions and administrator
approval.

Recovery workflow:

1. Users configure two security questions.
2. Users select the Forgot Password option.
3. Users provide their registered email and answers.
4. The backend verifies the submitted answers.
5. A password recovery request is created.
6. The administrator reviews the request.
7. The user checks the request status.
8. An approved user can proceed with password reset.
9. The new password is securely hashed before storage.

Recovery request statuses:

- Pending
- Approved
- Rejected
- Completed
- Expired
- Cancelled

This workflow demonstrates database-driven request
management, security verification, and role-based
administrative approval without requiring an external
SMS or email delivery service.

Security questions are intended for an academic
demonstration and are not recommended as the sole
recovery mechanism for production applications.

### 🛡️ 11. Admin Dashboard

The administrator module is designed to manage
platform operations and administrative workflows.

Administrative capabilities include:

- User management.
- Movie and web series management.
- Catalogue management and metadata quality checks.
- Password recovery request review.
- Recovery request approval or rejection.
- Platform information management.

---

## 🚀 What Makes StreamSphere Different?

StreamSphere combines multiple entertainment discovery
capabilities within a unified full-stack application.

| Feature | Conventional OTT Browsing | StreamSphere |
|---------|--------------------------|--------------|
| Content Discovery | Catalogue browsing | Intelligent multilingual discovery |
| Recommendations | Standard recommendations | Conversational AI-assisted discovery |
| Actor Search | Basic cast information | Dedicated filmography exploration |
| Content Insights | Ratings and reviews | Spoiler-free AI-assisted insights |
| Streaming Discovery | Platform-specific catalogue | Region-specific provider discovery |
| Watchlist | Saved content | Account-specific content management |
| Account Recovery | Conventional reset workflow | Security questions and admin approval |

The project's differentiation lies in integrating
these capabilities into a single cinema intelligence
platform rather than claiming that each individual
feature is entirely new.

---

## 🛠️ Technology Stack

### Backend

| Technology | Purpose |
|------------|---------|
| Java 21 | Core backend programming |
| Spring Boot | Backend application framework |
| Spring Web | RESTful API development |
| Spring Data JPA | Database access |
| Hibernate | Object-relational mapping |
| Spring Security | Authentication and authorization |
| JWT | Token-based authentication |
| BCrypt | Password hashing |
| Flyway | Database schema migrations |
| Maven | Dependency and build management |

### Frontend

| Technology | Purpose |
|------------|---------|
| React.js | Frontend development |
| Vite | Frontend development tooling |
| JavaScript | Application logic |
| HTML5 | Interface structure |
| CSS3 | Interface styling |
| Axios | Backend API communication |
| React Router | Client-side navigation |

### Database

| Technology | Purpose |
|------------|---------|
| PostgreSQL | Relational database |
| Spring Data JPA | Data persistence |
| Hibernate | Entity mapping |

### AI and External Integration

| Technology | Purpose |
|------------|---------|
| Generative AI (Spring AI) | Intelligent recommendations |
| LLM Integration | Natural-language processing |
| TMDB API | Movie, series and actor metadata |
| REST APIs | External service communication |

### Development Tools

- IntelliJ IDEA
- Visual Studio Code
- Postman
- Git
- GitHub
- pgAdmin
- Maven
- npm

---

## 🏗️ System Architecture

StreamSphere follows a layered full-stack architecture
that separates presentation, business logic, security,
data persistence, and external integrations.

```mermaid
flowchart TD
    U[User] --> F[React Frontend]
    A[Administrator] --> F

    F --> R[Spring Boot REST APIs]
    R --> S[Spring Security and JWT]
    S --> C[Controller Layer]
    C --> B[Service Layer]

    B --> D[Repository Layer]
    D --> P[(PostgreSQL Database)]

    B --> AI[AI Integration]
    B --> TMDB[TMDB API]

    AI --> M[Generative AI Model]
    TMDB --> E[Entertainment Metadata]
```

### Presentation Layer

Responsible for:

- User interface rendering.
- Navigation.
- User interactions.
- Form validation.
- API communication.
- Responsive design.

### Controller Layer

Responsible for:

- Receiving HTTP requests.
- Exposing REST endpoints.
- Request validation.
- Returning application responses.

### Service Layer

Responsible for:

- Business logic.
- Content discovery.
- Recommendation processing.
- Authentication workflows.
- Watchlist operations.
- Password recovery workflows.
- External API integration.

### Repository Layer

Responsible for:

- Database communication.
- Entity persistence.
- Query execution.
- Data retrieval.

### Security Layer

Responsible for:

- JWT validation.
- Authentication.
- Role-based authorization.
- Password hashing.
- Protected resource access.

---

## 📂 Project Structure

```text
StreamSphere2.O/
│
├── streamsphere-backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/streamsphere/
│   │   │   │       ├── admin/
│   │   │   │       ├── ai/
│   │   │   │       ├── audit/
│   │   │   │       ├── auth/
│   │   │   │       ├── cast/
│   │   │   │       ├── catalogue/
│   │   │   │       ├── common/
│   │   │   │       ├── config/
│   │   │   │       ├── connect/
│   │   │   │       ├── exception/
│   │   │   │       ├── history/
│   │   │   │       ├── movie/
│   │   │   │       ├── recommendation/
│   │   │   │       ├── security/
│   │   │   │       ├── series/
│   │   │   │       ├── streaming/
│   │   │   │       ├── tmdb/
│   │   │   │       ├── user/
│   │   │   │       ├── verdict/
│   │   │   │       └── watchlist/
│   │   │   │
│   │   │   └── resources/
│   │   │       ├── application.properties
│   │   │       └── db/migration/
│   │   └── test/
│   ├── pom.xml
│   ├── Dockerfile
│   └── .env.example
│
├── streamsphere/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   └── App.jsx
│   ├── tests/
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## 🗄️ Database Design

The relational database supports user accounts,
entertainment metadata, watchlists, actor associations,
AI conversation sessions, and password recovery workflows.

### Logical Database Entities

| Entity | Description |
|--------|-------------|
| Users | Registered user information |
| Movies | Movie catalogue |
| Web Series | Web series catalogue |
| Actors | Actor information |
| Cast Credits | Actor and content relationships |
| Genres | Content categories |
| Watchlists | User-specific saved content |
| AI Conversations & Messages | Multi-turn Sphere AI sessions |
| Security Questions | Available recovery questions |
| Security Answers | Hashed user recovery answers |
| Recovery Requests | Password recovery workflows |
| Reset Tokens | Temporary password reset credentials |
| Streaming Providers | Streaming platform information |

### Conceptual Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ WATCHLISTS : saves
    USERS ||--o{ RECOVERY_REQUESTS : submits
    USERS ||--o{ SECURITY_ANSWERS : configures
    USERS ||--o{ AI_CONVERSATIONS : owns
    AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
    SECURITY_QUESTIONS ||--o{ SECURITY_ANSWERS : defines
    RECOVERY_REQUESTS ||--o{ RESET_TOKENS : authorizes
    CONTENT ||--o{ WATCHLISTS : contains
    CONTENT ||--o{ CAST_CREDITS : includes
    ACTORS ||--o{ CAST_CREDITS : appears_in
    CONTENT ||--o{ AVAILABILITY : has
    STREAMING_PROVIDERS ||--o{ AVAILABILITY : provides
```

---

## 🔄 Application Workflow

### User Workflow

```mermaid
flowchart TD
    A[Visit StreamSphere] --> B[Browse Content]
    B --> C{User Action}
    C --> D[Explore Movies]
    C --> E[Explore Web Series]
    C --> F[Ask Sphere AI]
    C --> G[Explore Sphere Cast]
    C --> H[Read Sphere Verdict]
    C --> I[Open Sphere Connect]
    C --> J[Manage Watchlist]
```

### Authentication Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant F as React Frontend
    participant B as Spring Boot
    participant D as PostgreSQL

    U->>F: Enter login credentials
    F->>B: Send authentication request
    B->>D: Retrieve user account
    D-->>B: User information
    B->>B: Validate password
    B-->>F: Return JWT
    F->>B: Request protected resource
    B->>B: Validate JWT and role
    B-->>F: Authorized response
```

### Password Recovery Workflow

```mermaid
flowchart TD
    A[Forgot Password] --> B[Enter Registered Email]
    B --> C[Answer Two Security Questions]
    C --> D{Answers Verified?}
    D -->|No| E[Verification Failed]
    D -->|Yes| F[Create Recovery Request]
    F --> G[Admin Reviews Request]
    G --> H{Admin Decision}
    H -->|Rejected| I[Request Rejected]
    H -->|Approved| J[Authorize Password Reset]
    J --> K[Set New Password]
    K --> L[Hash and Update Password]
    L --> M[Recovery Completed]
```

### AI Recommendation Workflow

```mermaid
flowchart LR
    A[User Query] --> B[Intent Classification and Query Interpretation]
    B --> C[Catalogue and Cast Retrieval]
    C --> D[Relevant Content]
    D --> E[AI Processing or Grounded Ranking]
    E --> F[Recommendation Response]
    F --> G[Frontend Display]
```

---

## 📡 REST API Design

The following endpoints illustrate the API organization
implemented in the Spring Boot backend controllers.

### Authentication APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Authenticate user |
| POST | /api/auth/refresh | Refresh authentication |
| POST | /api/auth/logout | Logout user |

### Movie APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/movies | Retrieve movies (paginated/filtered) |
| GET | /api/movies/{id} | Retrieve movie details |
| GET | /api/movies/{id}/similar | Similar movies |

### Web Series APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/series | Retrieve web series |
| GET | /api/series/{id} | Retrieve series details |
| GET | /api/series/{id}/seasons | Retrieve seasons |

### Sphere AI APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/ai/chat | Conversational discovery & memory |
| POST | /api/ai/recommend | Content recommendations |
| GET | /api/ai/conversations | Saved user conversations |

### Sphere Cast APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/actors/search | Search actors |
| GET | /api/actors/{id} | Actor details |
| GET | /api/actors/{id}/movies | Actor movies |
| GET | /api/actors/{id}/series | Actor web series |
| GET | /api/actors/{id}/credits | Unified deduplicated credits |

### Sphere Verdict APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/verdicts/popular | Popular content verdicts |
| GET | /api/verdicts/{contentId} | Retrieve content insights |

### Sphere Connect APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/connect/{contentId} | Streaming availability |
| GET | /api/providers | Streaming providers |

### Watchlist & Personalization APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/watchlist | Retrieve saved content |
| POST | /api/watchlist/{contentId} | Add content |
| DELETE | /api/watchlist/{contentId} | Remove content |
| GET | /api/recommendations | Personalized recommendations |

### Password Recovery APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/forgot-password | Submit request |
| POST | /api/auth/recovery/check-status | Check status |
| POST | /api/auth/reset-password | Reset password |

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following software:

- Java Development Kit 21
- Maven
- Node.js
- npm
- PostgreSQL
- Git

API credentials may also be required for TMDB
and the configured AI provider.

### 1. Clone the Repository

```bash
git clone https://github.com/Divyamishra03125/StreamSphere2.O.git
cd StreamSphere2.O
```

### 2. Configure PostgreSQL

Create a PostgreSQL database:

```sql
CREATE DATABASE "streamsphere2.O";
```

Configure the database username and password
according to your local PostgreSQL installation.

### 3. Configure Backend Environment

Navigate to the backend directory:

```bash
cd streamsphere-backend
```

Copy `.env.example` to `.env` and fill in your values:

```env
DB_URL=jdbc:postgresql://localhost:5432/streamsphere2.O
DB_USERNAME=postgres
DB_PASSWORD=your_database_password

JWT_SECRET=your_secure_random_secret

TMDB_ACCESS_TOKEN=your_tmdb_access_token

AI_ENABLED=true
OPENAI_API_KEY=your_openai_api_key

FRONTEND_URL=http://localhost:5173

ADMIN_EMAIL=your_admin_email
ADMIN_INITIAL_PASSWORD=your_secure_admin_password
```

Never commit real credentials or API keys to GitHub.

### 4. Run the Backend

```bash
mvn clean install
mvn spring-boot:run
```

Default backend URL:

```text
http://localhost:8080
```

### 5. Run the Frontend

Open another terminal:

```bash
cd streamsphere
npm install
npm run dev
```

Default frontend URL:

```text
http://localhost:5173
```

### 6. Deploy Frontend on Vercel

1. Import `Divyamishra03125/StreamSphere2.O` in Vercel.
2. Set **Root Directory** to `streamsphere` (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Keep default environment variables for standalone bundled-catalogue mode (`VITE_APP_MODE=demo`), or set `VITE_APP_MODE=live` and `VITE_API_BASE_URL=https://<your-backend-host>/api` when connecting a hosted Spring Boot backend.

### 7. Access StreamSphere

Open your browser and navigate to:

```text
http://localhost:5173
```

---

## 🔒 Security Design

StreamSphere focuses on application-level security
through authentication, authorization, and protected
account management.

Security mechanisms include:

- BCrypt-based password hashing.
- JWT-based authentication.
- Role-based access control.
- Protected administrative endpoints.
- User-specific watchlist access.
- Security question answer hashing.
- Administrative password recovery approval.
- Temporary password reset authorization.
- Environment-based credential configuration.

### User Roles

| Role | Responsibilities |
|------|------------------|
| Guest | Browse publicly available content |
| User | Access personalized features |
| Admin | Manage administrative workflows |

Email: admin@streamsphere.local
Password: AdminStreamSphere2025!
---

## 🎨 User Interface Design

StreamSphere uses a modern cinematic interface
inspired by contemporary entertainment platforms.

Design characteristics:

- Dark-themed interface.
- Purple and cyan accent colours.
- Responsive layouts.
- Cinematic content cards.
- Dedicated discovery modules.
- Consistent navigation.
- User-friendly search interfaces.
- Interactive entertainment discovery.

### Main Navigation

- Home
- Movies
- Web Series
- Sphere AI
- Sphere Cast
- Sphere Verdict
- Sphere Connect
- Watchlist
- User Profile

---

## 📸 Application Screenshots

Add your actual application screenshots to a `screenshots`
directory to showcase the interface.

### Home Page

![Home Page](screenshots/home.png)

### Movies Page

![Movies Page](screenshots/movies.png)

### Web Series Page

![Web Series](screenshots/web-series.png)

### Sphere AI

![Sphere AI](screenshots/sphere-ai.png)

### Sphere Cast

![Sphere Cast](screenshots/sphere-cast.png)

### Sphere Verdict

![Sphere Verdict](screenshots/sphere-verdict.png)

### Sphere Connect

![Sphere Connect](screenshots/sphere-connect.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

---

## 🧪 Testing

The application is validated across the following
functional areas:

- User registration and login.
- JWT authentication.
- Role-based authorization.
- Movie and web series search.
- Actor filmography retrieval.
- AI recommendation responses.
- Watchlist management.
- Streaming provider discovery.
- Password recovery verification.
- Administrator approval workflows.
- Responsive frontend behaviour.
- External API failure handling.

Run backend tests using:

```bash
cd streamsphere-backend
mvn test
```

Run frontend tests and build using:

```bash
cd streamsphere
npm test
npm run build
```

---

## 📈 Learning Outcomes

Developing StreamSphere provides practical exposure to:

- Java backend development.
- Spring Boot application architecture.
- RESTful API development.
- React-based frontend development.
- PostgreSQL database management.
- Object-relational mapping.
- JWT authentication.
- Spring Security.
- Role-based authorization.
- Generative AI integration.
- External API integration.
- Full-stack application development.
- Administrative workflow management.
- Secure credential management.
- Git and GitHub version control.

---

## 🔮 Future Enhancements

- Advanced conversational AI with contextual memory.
- Improved recommendation ranking.
- Expanded movie and web series catalogue.
- More comprehensive actor filmographies.
- Multilingual conversational AI.
- Content-based recommendation algorithms.
- Personalized viewing preference profiles.
- Advanced search and filtering.
- Redis-based caching.
- Docker containerization.
- Cloud deployment.
- Automated CI/CD pipelines.
- WebAuthn and passkey-based account recovery.
- Application monitoring and analytics.
- Comprehensive automated testing.

---

## ⚠️ Limitations

- Movie and web series metadata depends on
  external data availability.
- Actor filmography completeness may vary.
- AI-generated recommendations and insights may
  contain inaccuracies.
- Streaming availability varies by region and time.
- External APIs may impose rate limits or usage costs.
- Security question recovery is a demonstration
  workflow and requires stronger verification
  for production use.
- The platform does not guarantee full-length
  playback of third-party copyrighted content.

---

## 📜 Content and API Disclaimer

StreamSphere is an educational software development
project created to demonstrate full-stack development,
AI integration, and entertainment discovery.

Movie posters, actor images, descriptions, and other
entertainment metadata belong to their respective
copyright holders.

This product uses the TMDB API but is not endorsed
or certified by TMDB.

StreamSphere does not promote piracy or unauthorized
distribution of copyrighted entertainment content.

Users are directed to legitimate streaming providers
where availability information is supported.

---

## 👨‍💻 Developer

### Divya Mishra

Computer Science and Engineering Undergraduate (2027)

Java Backend Developer | Full Stack Developer | AI Enthusiast

Areas of Interest:

- Java Development
- Spring Boot
- Backend Engineering
- Full Stack Development
- Generative AI
- REST API Development
- Database Management
- Software Engineering

GitHub: https://github.com/Divyamishra03125

---

## 🤝 Contributions

Suggestions, improvements, and constructive feedback
are welcome.

To contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Commit your changes.
5. Push the branch.
6. Open a pull request.

---

## 📄 License

A project license has not yet been specified.
Refer to the LICENSE file if one is added.

Third-party content and API data remain subject to
their respective licenses and usage terms.

---

## ⭐ Support

If you find StreamSphere interesting, consider
starring the repository and sharing your feedback.

---

<div align="center">

### 🎬 StreamSphere

**Beyond Streaming. Discover Smarter.**

Built with Java, Spring Boot, React.js, PostgreSQL
and Generative AI.

Developed by **Divya Mishra**

</div>
