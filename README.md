# MakeTrip — Full-Stack Application & AWS Deployment

A travel planning platform with personalized recommendations, containerized using Docker and deployed on AWS.

## Project Overview

MakeTrip is a full-stack web application that simplifies travel planning. Users can browse a catalog of hotels, restaurants, flights and activities, receive personalized recommendations, book services, and combine selected offers into custom tours.

This repository also contains the infrastructure and deployment configuration used to run MakeTrip on AWS.

## Application Features

### Guest
- User registration and authentication.

### Registered User
- Browse hotels, restaurants, flights and activities.
- Search and filter by keywords, location, price, tags and service type.
- View service details, photo galleries and reviews.
- Save services to favorites.
- Book services.
- Receive personalized recommendations.
- Create, edit and manage custom tours.
- View personal profile and booking history.

### Administrator
- Create, edit and delete services.
- Manage media uploads through Cloudinary.
- Assign tags to services.
- Moderate reviews and manage bookings.
- Access an administrative dashboard.

## Recommendation Engine

MakeTrip uses a hybrid recommendation model combining three components:

| Component | Weight | Description |
|---|---:|---|
| Collaborative Filtering | 0.50 | Recommendations based on interactions of similar users |
| Content-Based Filtering | 0.35 | Matching services against user preference profiles |
| Popularity | 0.15 | Rating and weighted user engagement |

Additional features:
- Implicit user preference profiles.
- Interaction-based recommendation scoring.
- Penalties for heavily interacted services.
- Cold-start support.
- Asynchronous user similarity calculations.

## Technology Stack

### Frontend
- React 19
- Vite
- React Router
- TanStack React Query
- Axios
- Tailwind CSS
- Framer Motion

### Backend
- Node.js
- Express.js
- PostgreSQL (`pg`)
- Zod
- JWT authentication
- bcrypt

### Database & Media
- PostgreSQL
- Amazon RDS
- Cloudinary

### DevOps & Infrastructure
- AWS EC2 — application hosting
- Amazon RDS — managed PostgreSQL database
- Docker — application containerization
- Docker Compose — multi-container orchestration
- Nginx — static frontend hosting and API reverse proxy
- GitHub — source code management

## Infrastructure Architecture

The application is deployed on an AWS EC2 instance using Docker Compose.

```text
                    Internet
                       |
                       |
                 AWS EC2 Instance
                       |
                    Port 80
                       |
                       v
               +---------------+
               |     Nginx     |
               |   Frontend    |
               +---------------+
                       |
                /api   |
                       v
               +---------------+
               |   Node.js     |
               |   Express     |
               |    Backend    |
               +---------------+
                       |
                 PostgreSQL
                       |
                       v
               +---------------+
               |   Amazon RDS  |
               |   PostgreSQL  |
               +---------------+

               Cloudinary
               (Media Storage)
```

### Deployment Design

- The frontend is built using a multi-stage Dockerfile.
- The production frontend is served by Nginx.
- Nginx forwards `/api` requests to the backend container.
- The backend runs as a separate Node.js container.
- Docker Compose manages both application services.
- The PostgreSQL database runs on Amazon RDS, separately from the application containers.
- The RDS instance is not publicly accessible and accepts connections from the EC2 security group.
- Cloudinary handles image storage.

### Docker Services

| Service | Technology | Purpose |
|---|---|---|
| frontend | Nginx | Static files and reverse proxy |
| backend | Node.js | REST API and application logic |
| database | Amazon RDS | Persistent PostgreSQL storage |

The database is managed externally by Amazon RDS rather than running as a Docker container.

## Repository Structure

```text
MakeTrip-DevOps/
│
├── src/                    # Backend application
├── frontend/               # React application
│   ├── src/
│   ├── Dockerfile
│   └── nginx.conf
│
├── db/                     # Database schema and migrations
│
├── Dockerfile              # Backend image
├── compose.yaml            # Application services
├── .dockerignore
├── .env.example
└── README.md
```

## Running with Docker

### Prerequisites

- Docker Engine
- Docker Compose plugin
- PostgreSQL database accessible to the backend
- Cloudinary account

### Configuration

Create an environment file:

```bash
cp .env.example .env
```

Configure the required environment variables:

```env
NODE_ENV=production
PORT=4000

DATABASE_URL=your_postgresql_connection_string
DB_SSL=true

JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Never commit `.env` or other files containing credentials to Git.

### Build and Start

```bash
sudo docker compose up -d --build
```

Check running containers:

```bash
sudo docker compose ps
```

View application logs:

```bash
sudo docker compose logs -f
```

Stop the application:

```bash
sudo docker compose down
```

## AWS Deployment

The application is currently deployed on AWS.

### EC2
- Ubuntu Linux
- Docker Engine
- Docker Compose
- Frontend and backend containers

### Amazon RDS
- PostgreSQL 18
- Private database instance
- Single-AZ deployment
- Automated backups with 7-day retention

### Security
- Database is not publicly accessible.
- RDS security group allows connections from the EC2 security group.
- Backend environment variables are stored outside the Git repository.
- Only the Nginx frontend container publishes the application HTTP port.

## Database

The application uses PostgreSQL with:
- UUID primary keys.
- Foreign key constraints.
- ENUM types.
- JSONB fields.
- Full-text search.
- User interaction tracking.
- Precomputed user similarity data.

Database schema and migration files are located in the `db/` directory.

## Future Improvements

- GitHub Actions CI/CD pipeline.
- Automated Docker image builds.
- Container image publishing to GitHub Container Registry.
- Automated deployment to AWS EC2.
- HTTPS and custom domain configuration.
- Infrastructure as Code (Terraform).

## Project Goals

This project serves as a practical learning environment for:
- Docker and containerization.
- Docker Compose.
- Linux server administration.
- AWS EC2 and Amazon RDS.
- Nginx reverse proxy configuration.
- PostgreSQL database migration and backup management.
- CI/CD automation.
