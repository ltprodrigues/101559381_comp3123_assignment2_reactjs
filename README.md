# Employee Manager — COMP3123 Assignment 2

**Student:** Leticia Rodrigues  
**Student ID:** 101559381

A full-stack employee management application built with React, Express and MongoDB. Users can manage their own employees, search by department or position, and upload profile pictures.

## Technologies

- Frontend: React, Vite, React Router, Axios and custom CSS
- Backend: Node.js, Express and Mongoose
- Database: MongoDB
- Authentication: JWT and bcrypt
- Images: Cloudinary
- Security: Helmet, CORS, express-rate-limit and express-validator
- Logging: Morgan and Winston
- Containers: Docker Compose and Nginx
- API testing: Postman

## Features

- Signup and login using a username or email
- Protected frontend routes
- Employee creation, listing, details, editing and deletion
- Confirmation before deleting an employee
- Search by department, position or both
- Profile picture upload, preview, replacement and display
- Per-user employee ownership enforced by the backend
- Session persistence after page refresh
- Logout and invalid-session handling
- Validation and user-friendly error messages
- Local logging and a health-check endpoint

## Architecture

The browser loads the React application from Nginx and sends API requests
to Express through Axios. Express authenticates requests and accesses MongoDB.
The backend uploads profile pictures to Cloudinary and stores their URLs
and public IDs in MongoDB.

Docker Compose starts four services:

| Service | Purpose | Host address |
| --- | --- | --- |
| frontend | Nginx serving the React production build | http://localhost:5173 |
| backend | Express API | http://localhost:3000 |
| mongo | MongoDB database | Internal Docker network only |
| mongo-express | Database viewer | http://localhost:8081 |

MongoDB is not published to the host. The backend connects using the
Compose service name `mongo`, rather than `localhost`.

## Project Structure

- `backend/`: API, configuration, controllers, models, routes, middleware and services
- `frontend/`: React application, Dockerfile and Nginx configuration
- `postman/`: exported API test collection
- `docker-compose.yml`: four-service container configuration
- `.env.example`: root Compose configuration template

## Run with Docker Compose

### Prerequisites

- Docker Desktop running with Linux containers
- Git
- A Cloudinary account for profile picture uploads

### 1. Clone the repository

```bash
git clone https://github.com/ltprodrigues/101559381_comp3123_assignment2_reactjs.git
cd 101559381_comp3123_assignment2_reactjs
```

### 2. Configure environment files

From the project root:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit the root `.env` and set:

- A randomly generated `JWT_SECRET`
- `MONGO_EXPRESS_USERNAME`
- `MONGO_EXPRESS_PASSWORD`

Keep these Docker connection values:

```dotenv
MONGODB_URI=mongodb://mongo:27017/comp3123_assignment2
PORT=3000
CORS_ORIGIN=http://localhost:5173
VITE_API_URL=http://localhost:3000/api/v1
```

Enter valid Cloudinary credentials in `backend/.env`.

Compose reads `backend/.env` and overrides its MongoDB URI, JWT secret,
port and CORS origin with the settings specified in the Compose configuration.

The frontend API URL is supplied during the Docker image build.

### 3. Build and start

```bash
docker compose up --build -d
docker compose ps
```

Wait until the backend and MongoDB report healthy.

Open:

- Application: http://localhost:5173
- Health check: http://localhost:3000/health
- Mongo Express: http://localhost:8081

Sign in to Mongo Express using the credentials configured in the root `.env`.

### 4. Create application accounts

A fresh MongoDB volume contains no application accounts.
Create an account through Signup or run the Postman signup requests.

The Postman test scenarios use these fictional accounts:

| Account | Username | Email | Password |
| --- | --- | --- | --- |
| A | docker_user_a | docker.user.a@example.com | DockerUserA@123 |
| B | docker_user_b | docker.user.b@example.com | DockerUserB@123 |

These accounts are created during testing; they are not automatically seeded.

### Stop and restart

```bash
docker compose down
docker compose up -d
```

The named MongoDB volume preserves accounts and employees when containers
are removed and recreated.

`docker compose down -v` deletes the named volumes and their data.

### Logs

```bash
docker compose logs backend
docker compose exec backend sh -c 'tail -n 20 /app/logs/app.log'
```

## Run Locally without Docker

Prerequisites: Node.js compatible with the project dependencies,
MongoDB running locally or an Atlas connection, and Cloudinary credentials.

Configure `backend/.env` with:

- A reachable MongoDB URI
- A JWT secret
- `PORT=3000`
- `CORS_ORIGIN=http://localhost:5173`
- Cloudinary credentials

Configure `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3000/api/v1
```

Stop the Docker stack first to release the application ports:

```bash
docker compose down
```

In one terminal:

```bash
cd backend
npm ci
npm start
```

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

## Environment Variables

| Variable | Purpose |
| --- | --- |
| MONGODB_URI | MongoDB connection URI |
| JWT_SECRET | Secret used to sign and verify JWTs |
| JWT_EXPIRES_IN | Token lifetime |
| PORT | Backend listening port |
| NODE_ENV | Node application environment |
| CORS_ORIGIN | Allowed frontend origin |
| CLOUDINARY_CLOUD_NAME | Cloudinary account cloud name |
| CLOUDINARY_API_KEY | Cloudinary API key |
| CLOUDINARY_API_SECRET | Cloudinary API secret |
| VITE_API_URL | Frontend API base URL |
| MONGO_EXPRESS_USERNAME | Mongo Express basic-auth username |
| MONGO_EXPRESS_PASSWORD | Mongo Express basic-auth password |

Actual `.env` files are excluded from Git. Frontend environment variables
are visible in the browser and must never contain secrets.

## API Endpoints

API base URL: `http://localhost:3000/api/v1`

Employee endpoints require `Authorization: Bearer <jwt>`.

| Method | Endpoint | Success | Purpose |
| --- | --- | --- | --- |
| POST | /user/signup | 201 | Register a user |
| POST | /user/login | 200 | Login with username or email |
| GET | /emp/employees | 200 | List the current user's employees |
| POST | /emp/employees | 201 | Create an employee |
| GET | /emp/employees/search | 200 | Search the current user's employees |
| GET | /emp/employees/:eid | 200 | View an owned employee |
| PUT | /emp/employees/:eid | 200 | Update an owned employee |
| DELETE | /emp/employees?eid=ID | 204 | Delete an owned employee |

Health check, outside the API base path: `GET /health`.

Search accepts `department`, `position`, or both. Matching is case-insensitive.
No matches return a successful response with an empty employee list.

Example:

```text
GET /api/v1/emp/employees/search?department=Engineering&position=Developer
```

Create and update accept `multipart/form-data` with the employee fields
and a file field named `profile_picture`.

Employee fields include `first_name`, `last_name`, `email`, `position`,
`salary`, `date_of_joining` and `department`.

## Authentication and Authorization

Passwords are hashed with bcrypt. Successful login returns a JWT.

AuthContext manages the frontend authentication state. The JWT is stored
in localStorage so the session survives refreshes. The shared Axios instance
attaches it to protected requests.

When a protected request returns 401, the application clears the session
and redirects to Login with an invalid or expired session message.

The backend determines ownership from the authenticated user.
Frontend route protection is supplemented by server-side ownership checks.

### localStorage Trade-off

localStorage makes session persistence straightforward, but JavaScript
can access the stored token. An XSS vulnerability could expose it.
HTTP-only cookies would require a different authentication and CSRF design.

## Security

- Password hashing with bcrypt
- JWT verification for protected endpoints
- Server-side employee ownership checks
- Input validation and centralized JSON error handling
- Helmet security headers
- CORS restricted to the configured frontend origin
- Authentication rate limiting: 20 requests per 15-minute window per IP
- File type, size and image validation
- Cloudinary image storage
- Secrets supplied through environment variables

The application handles validation failures, invalid credentials,
unauthorized access, missing resources, conflicts, rate limiting,
upload rejection and network errors.

## Frontend Routes and Components

| Route | Screen | Access |
| --- | --- | --- |
| /login | Login | Public |
| /signup | Signup | Public |
| /employees | Employee directory and search | Authenticated |
| /employees/add | Add employee | Authenticated |
| /employees/:id | Employee details | Authenticated |
| /employees/:id/edit | Edit employee | Authenticated |
| Other URLs | Not Found | Route fallback |

Main files:

- `src/api/axios.js`: shared API client and interceptors
- `src/context/AuthContext.jsx`: authentication state and session handling
- `src/components/ProtectedRoute.jsx`: protected route access
- `src/pages/`: login, signup and employee screens

## Profile Picture Persistence

Pictures are stored in Cloudinary rather than inside the containers.
MongoDB stores their URLs and public IDs.

No local upload volume is required for this storage approach.
Cloudinary credentials and internet access are required for uploads.

## Logging and Health Check

Morgan and Winston collect request and application logs under `backend/logs`
during local execution and `/app/logs` inside Docker.

A named Docker volume preserves the container's log directory.
Logs are intended to exclude passwords, JWT secrets and full tokens.

`GET http://localhost:3000/health` returns the API and database status.
Docker uses this endpoint for the backend health check.

## Postman Testing

Import:

```text
postman/COMP3123 Assignment 2.postman_collection.json
```

Use the collection variables:

- `baseUrl`: `http://localhost:3000/api/v1`
- `tokenA` and `tokenB`: populated by the login post-response scripts
- `employeeAId` and `employeeBId`: IDs returned when test employees are created

Select No Environment, or ensure an active environment does not override
these collection variables with outdated values.

Run signup and login first, then employee creation, listing, search,
updates and authorization tests. Run successful deletion after the tests
that require the employee. Run rate-limit testing last.

Select local files again for picture-upload requests.
Refresh expired tokens by rerunning the appropriate login request.

Tests cover successful operations and failure scenarios, including
two-user ownership checks, invalid tokens, validation, rejected uploads,
search and rate limiting.

Frontend tests also cover logout, protected routes, session handling,
employee management and user-visible error messages.

## Limitations and Operational Notes

- This submission uses the Docker option and does not provide public hosting.
- New installations start with an empty database.
- Cloudinary requires external credentials and internet access.
- Postman upload file paths must be configured on the tester's computer.
- Changing VITE_API_URL requires rebuilding the frontend image.
- JWTs in localStorage remain subject to the XSS trade-off described above.
- The Docker database is separate from any Atlas database used during development.

## Submission Evidence

The accompanying screenshot document records application workflows,
validation errors, search, uploads, authentication and authorization,
rate limiting, MongoDB data, logging, health checks and Docker operation.