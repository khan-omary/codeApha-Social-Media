# khanPost

A text-based social media platform built with Node.js, Express.js, MySQL, HTML, CSS, and JavaScript.

khanPost provides a simple environment where users can express their thoughts, share written posts, interact with others, and build personal connections through a following system.

The platform focuses on written communication and a distraction-free user experience.

## Features

### Authentication

- User registration
- User login
- JWT-based authentication
- Secure password hashing
- Login rate limiting
- Protected API endpoints

### User Profiles

- Personal user profiles
- Profile information updates
- Username management
- Profile biography
- Profile image upload
- Profile image removal
- User search
- Public profile viewing for authenticated users

### Posts

- Create text-based posts
- Edit personal posts
- Delete personal posts
- View individual posts
- View posts by user
- Paginated post retrieval
- Personalized news feed

### Social Interactions

- Like and unlike posts
- View like counts
- Create comments
- Edit personal comments
- Delete personal comments
- Follow and unfollow users
- View followers
- View following lists
- Check follow status

### User Interface

- Responsive design
- Emerald green color theme
- Light and dark modes
- Mobile-friendly navigation
- Support for right-to-left text
- Automatic draft saving

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| JavaScript ES6 | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MySQL / MariaDB | Relational database |
| MySQL2 | Database connectivity |
| JSON Web Token | Authentication |
| bcrypt | Password hashing |
| Joi | Request validation |
| Multer | File upload handling |
| Helmet | HTTP security headers |
| Git | Version control |

## Project Structure

```text
CodeAlpha_SocialMediaAPP/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── frontend/
│   ├── assets/
│   │   ├── images/
│   │   └── icons/
│   ├── css/
│   │   ├── variables.css
│   │   ├── global.css
│   │   ├── auth.css
│   │   ├── feed.css
│   │   ├── profile.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── auth.js
│   │   ├── posts.js
│   │   ├── comments.js
│   │   ├── likes.js
│   │   ├── follows.js
│   │   ├── profile.js
│   │   ├── theme.js
│   │   └── utils.js
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   └── profile.html
├── database/
│   └── schema.sql
├── .gitignore
└── README.md
```

## Application Architecture

The backend follows a modular architecture that separates database operations, request handling, authentication, and routing.

| Component | Responsibility |
|---|---|
| Models | Database operations |
| Controllers | Request handling and validation |
| Routes | API endpoint definitions |
| Middleware | Authentication and file processing |
| Configuration | Database and environment configuration |
| Frontend | User interface and API communication |

## Database Design

The application uses five relational database tables.

| Table | Description |
|---|---|
| users | Stores user accounts and profile information |
| posts | Stores text-based posts |
| comments | Stores comments associated with posts |
| likes | Stores user reactions to posts |
| follows | Stores relationships between users |

### Database Relationships

- A user can create multiple posts.
- A user can create multiple comments.
- A post can receive multiple comments.
- A post can receive multiple likes.
- A user can follow multiple users.
- A user can have multiple followers.

Composite primary keys prevent duplicate likes and follow relationships.

Foreign keys maintain relationships between records, while indexes support efficient data retrieval.

## Installation

### 1. Requirements

- Node.js 24
- npm
- MySQL or MariaDB
- Git
- A modern web browser

### 2. Clone the Repository

```bash
git clone https://github.com/khan-omary/codealpha_tasks.git
cd codealpha_tasks/CodeAlpha_SocialMediaAPP
```

### 3. Install Dependencies

```bash
cd backend
npm ci
```

### 4. Configure the Database

Start MySQL or MariaDB and import the following SQL file using phpMyAdmin or MySQL Workbench.

```text
database/schema.sql
```

The script creates the required database and tables.

Database name:

```text
social_media_db
```

Use an empty database for the initial installation.

### 5. Environment Configuration

Create a `.env` file inside the backend directory.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the following environment variables.

```env
NODE_ENV=development
PORT=4000

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_database_username
DB_PASSWORD=your_database_password
DB_NAME=social_media_db

JWT_SECRET=your_generated_secret
JWT_EXPIRES_IN=2h
```

Generate a random JWT secret.

```bash
node -p "require('node:crypto').randomBytes(64).toString('hex')"
```

Replace all placeholder values with your local configuration.

### 6. Start the Application

```bash
npm run dev
```

The Express server serves both the frontend and backend from the same origin.

Open the application in your browser.

| Page | URL |
|---|---|
| Home | http://127.0.0.1:4000/ |
| Login | http://127.0.0.1:4000/login.html |
| Register | http://127.0.0.1:4000/register.html |
| Profile | http://127.0.0.1:4000/profile.html |

The frontend uses the current browser origin for API communication.

```javascript
export const SERVER_URL = window.location.origin;
```

A separate frontend development server is not required.

## API Documentation

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Authenticate a user |

### User Management

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/users/me | Retrieve the current profile |
| PATCH | /api/users/me | Update profile information |
| PATCH | /api/users/me/image | Upload a profile image |
| DELETE | /api/users/me/image | Remove a profile image |
| GET | /api/users/search?q=ahmad | Search for users |
| GET | /api/users/:username | Retrieve a user profile |
| GET | /api/users/:userId/posts | Retrieve user posts |

### Posts

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/posts | Retrieve all posts |
| POST | /api/posts | Create a post |
| GET | /api/posts/feed | Retrieve the personalized feed |
| GET | /api/posts/:id | Retrieve a single post |
| PATCH | /api/posts/:id | Update a post |
| DELETE | /api/posts/:id | Delete a post |

### Comments

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/posts/:id/comments | Retrieve post comments |
| POST | /api/posts/:id/comments | Create a comment |
| PATCH | /api/comments/:id | Update a comment |
| DELETE | /api/comments/:id | Delete a comment |

### Likes

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/posts/:id/likes | Like a post |
| DELETE | /api/posts/:id/likes | Unlike a post |
| GET | /api/posts/:id/likes | Retrieve like status |

### Follow System

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/users/:userId/follow | Follow a user |
| DELETE | /api/users/:userId/follow | Unfollow a user |
| GET | /api/users/:userId/followers | Retrieve followers |
| GET | /api/users/:userId/following | Retrieve following |
| GET | /api/users/:userId/follow-status | Retrieve follow status |

## Authentication

Protected endpoints require a valid JWT access token.

Include the token in the HTTP Authorization header.

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

## API Request Examples

### Create a Post

```http
POST /api/posts
Content-Type: application/json
Authorization: Bearer YOUR_ACCESS_TOKEN
```

```json
{
    "content": "Learning something new every day."
}
```

### Create a Comment

```http
POST /api/posts/1/comments
Content-Type: application/json
Authorization: Bearer YOUR_ACCESS_TOKEN
```

```json
{
    "content": "Great post!"
}
```

### Search Users

```http
GET /api/users/search?q=ahmad&page=1&limit=10
```

### Retrieve News Feed

```http
GET /api/posts/feed?page=1&limit=10
```

## Profile Image Management

Profile images are uploaded using multipart form data.

| Property | Value |
|---|---|
| Field name | profileImage |
| Maximum file size | 2 MiB |
| Supported formats | JPEG, PNG, WebP |
| Storage directory | backend/uploads/profiles/ |

Uploaded profile images are excluded from version control.

## Security

The application implements several security measures.

- Password hashing using bcrypt
- JWT-based authentication
- Token expiration
- Server-side input validation
- Parameterized SQL queries
- Resource ownership verification
- Login rate limiting
- File size and image validation
- HTTP security headers
- Centralized error handling
- Environment-based configuration

Users can only modify or delete their own posts and comments.

Sensitive configuration values and uploaded user files are excluded from the repository.

Use HTTPS before deploying the application to a public network.

## Testing

The application includes automated API integration tests using the Node.js test runner.

Start the backend against an isolated test database.

Run the following command inside the backend directory.

```bash
node --test tests/socialMedia.test.js
```

### Test Coverage

- Authentication and authorization
- User registration
- Duplicate registration prevention
- Invalid login handling
- Profile management
- User search
- Profile image validation
- Profile image upload and deletion
- Post creation and management
- Post ownership verification
- Pagination
- Like and unlike operations
- Comment management
- Follow and unfollow operations
- Personalized news feed
- Login rate limiting

### Recorded Test Results

| Metric | Result |
|---|---|
| Total Tests | 43 |
| Passed | 43 |
| Failed | 0 |
| Skipped | 0 |

These results were recorded during local development.

## Local Network Access

The application can be accessed from other devices connected to the same trusted local network when the Express server listens on the appropriate network interface and the firewall permits access.

Example:

```text
http://192.168.137.1:4000/login.html
```

Replace the example IP address with the actual IPv4 address of the server.

Local network testing does not require an external internet connection when all required resources are stored locally.

## Future Improvements

- Real-time notifications
- Bookmarking posts
- Private messaging
- Hashtag support
- Post search
- Email verification
- Password recovery
- Content reporting and moderation

## Author

**Mohammad Fahim Omary**

Full Stack Developer

## Internship

- Organization: CodeAlpha
- Domain: Full Stack Development
- Task 02: Social Media Platform
- Application Name: khanPost

## Acknowledgment

This project was developed as part of the CodeAlpha Full Stack Development Internship to improve practical skills in web development, RESTful API design, database management, authentication, and software security.