# Survey Management Platform

A comprehensive survey management platform built with Next.js, PostgreSQL, and Vercel. This application allows administrators to create and manage surveys while users can complete them and track their responses.

## Features

### For Users
- **User Authentication**: Secure registration and login system
- **Survey Dashboard**: View all available surveys
- **Interactive Survey Taking**: Step-by-step survey completion with progress tracking
- **Response Tracking**: See which surveys you've already completed

### For Administrators
- **Admin Dashboard**: Comprehensive survey management interface
- **Survey Creation**: Create surveys with multiple question types:
  - Text input
  - Multiple choice
  - Checkbox (multiple selections)
  - Rating scale (1-5)
- **Survey Management**: Activate/deactivate surveys, view responses
- **Response Analytics**: View all user responses to surveys

## Tech Stack

- **Frontend**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT-based authentication
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd survey-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env.local` and update the values:
   ```bash
   cp .env.example .env.local
   ```
   
   Update the following variables in `.env.local`:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/survey_db"
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret-key-here"
   JWT_SECRET="your-jwt-secret-here"
   ADMIN_EMAIL="admin@example.com"
   ADMIN_PASSWORD="admin123"
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npx prisma generate
   
   # Run database migrations
   npx prisma db push
   
   # (Optional) Seed the database with sample data
   npx prisma db seed
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

### Creating an Admin User

To create an admin user, you can either:

1. **Use the registration form** and manually update the user role in the database:
   ```sql
   UPDATE users SET role = 'ADMIN' WHERE email = 'your-admin-email@example.com';
   ```

2. **Use the environment variables** to set default admin credentials and create the user programmatically.

## Database Schema

The application uses the following main entities:

- **Users**: Store user authentication and profile information
- **Surveys**: Survey metadata and configuration
- **Questions**: Individual questions within surveys
- **SurveyResponses**: User responses to surveys
- **Answers**: Individual answers to questions

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

### Surveys (User)
- `GET /api/surveys` - Get available surveys for user
- `GET /api/surveys/[id]` - Get specific survey details
- `POST /api/surveys/[id]/submit` - Submit survey response

### Admin
- `GET /api/admin/surveys` - Get all surveys (admin only)
- `POST /api/admin/surveys` - Create new survey (admin only)
- `PATCH /api/admin/surveys/[id]` - Update survey (admin only)
- `DELETE /api/admin/surveys/[id]` - Delete survey (admin only)

## Deployment

### Vercel Deployment

1. **Connect your repository to Vercel**
   - Push your code to GitHub/GitLab/Bitbucket
   - Import the project in Vercel dashboard

2. **Set up environment variables in Vercel**
   - Add all environment variables from `.env.local`
   - Make sure to use production database URL

3. **Deploy**
   - Vercel will automatically deploy on every push to main branch

### Database Setup for Production

1. **Set up PostgreSQL database** (recommended providers):
   - Vercel Postgres
   - Supabase
   - Railway
   - PlanetScale

2. **Update DATABASE_URL** in Vercel environment variables

3. **Run migrations** in production:
   ```bash
   npx prisma db push
   ```

## Security Features

- **Password Hashing**: Uses bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Server-side validation for all inputs
- **SQL Injection Protection**: Prisma ORM prevents SQL injection
- **CORS Protection**: Proper CORS configuration
- **Environment Variables**: Sensitive data stored in environment variables

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email your-email@example.com or create an issue in the repository.
