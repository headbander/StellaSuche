# Stella Suche

> Job scraper and search platform for Stella NRW teaching positions with automated email alerts

## 📋 Overview

Stella Suche is a Node.js/TypeScript application that automatically scrapes job postings from the [Stella NRW portal](https://www.schulministerium.nrw.de/BiPo/Stella/online), stores them in a SQLite database, and sends daily email notifications for saved search alerts.

## ✨ Features

- 🔍 **Automated Scraping**: Daily scraping of Stella NRW job portal using Playwright
- 💾 **SQLite Database**: Persistent storage with Prisma ORM
- 🔎 **Search API**: RESTful API to search and filter job postings
- 📧 **Email Alerts**: Create search alerts and receive daily notifications for matching jobs
- ⏰ **Scheduled Jobs**: Configurable cron-based scheduling for scraping and alerts
- 🚀 **Fast API**: Built with Fastify for high performance
- 📊 **Job Statistics**: Track new, updated, and inactive job postings

## 🛠️ Tech Stack

- **Runtime**: Node.js 20+
- **Language**: TypeScript
- **Web Framework**: Fastify
- **Database**: SQLite with Prisma ORM
- **Scraping**: Playwright (Chromium)
- **Scheduling**: node-cron
- **Email**: nodemailer
- **Validation**: Zod

## 📁 Project Structure

```
StellaSuche/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── index.ts               # Application entry point
│   ├── server.ts              # Fastify server setup
│   ├── config.ts              # Configuration management
│   ├── db/
│   │   └── client.ts          # Prisma client singleton
│   ├── scraper/
│   │   └── stellaScraper.ts   # Playwright-based scraper
│   ├── routes/
│   │   ├── jobs.ts            # Job API routes
│   │   └── alerts.ts          # Alert API routes
│   ├── services/
│   │   ├── jobService.ts      # Job business logic
│   │   ├── alertService.ts    # Alert business logic
│   │   └── emailService.ts    # Email notifications
│   ├── jobs/
│   │   └── scheduler.ts       # Cron job scheduler
│   └── types/
│       └── job.ts             # TypeScript type definitions
├── .env.example               # Environment variables template
├── package.json
├── tsconfig.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or higher
- npm 10 or higher

### Installation

1. **Clone the repository**

```bash
cd StellaSuche
```

2. **Install dependencies**

```bash
npm install
```

3. **Install Playwright browsers**

```bash
npx playwright install chromium
```

4. **Create environment file**

```bash
cp .env.example .env
```

5. **Configure environment variables**

Edit `.env` and update the following:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="file:./dev.db"

# Stella NRW Portal
# TODO: Update STELLA_JOBS_URL after exploring the actual portal structure
STELLA_BASE_URL=https://www.schulministerium.nrw.de/BiPo/Stella/online
STELLA_JOBS_URL=https://www.schulministerium.nrw.de/BiPo/Stella/online

# Scraping Configuration
SCRAPER_HEADLESS=true
SCRAPER_TIMEOUT=30000

# Email Configuration (SMTP)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=your-email@gmail.com
MAIL_PASS=your-app-password
MAIL_FROM=stella-alerts@example.com

# Scheduler (Cron format: minute hour day month weekday)
SCRAPE_CRON_SCHEDULE=0 5 * * *  # 5:00 AM daily
```

6. **Initialize database**

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### Development

Start the development server with hot-reload:

```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Production

Build and run in production:

```bash
npm run build
npm start
```

## 📝 Important Configuration Steps

### 🎯 Stella Portal Selectors

The scraper uses generic CSS selectors that **must be customized** based on the actual Stella portal structure.

**To update the scraper:**

1. Navigate to the Stella portal in a browser
2. Inspect the HTML structure of job listings
3. Update the selectors in `src/scraper/stellaScraper.ts`:

```typescript
// TODO: Update these selectors based on actual HTML structure
const jobCards = await page.$$('.job-card');  // Update selector
const title = await card.$eval('.job-title', ...);  // Update selector
const school = await card.$eval('.job-school', ...);  // Update selector
// ... etc
```

Look for TODO comments in the scraper file for all areas that need customization.

### 📧 Email Configuration

For Gmail, you need to:

1. Enable 2-factor authentication
2. Create an [App Password](https://myaccount.google.com/apppasswords)
3. Use the app password in `MAIL_PASS`

For other providers, check their SMTP documentation.

## 🔌 API Documentation

### Health Check

```bash
GET /health
```

Returns server status and uptime.

### Get Job Statistics

```bash
GET /api/jobs/stats
```

Returns statistics about jobs (total, active, inactive, added today).

### Search Jobs

```bash
GET /api/jobs?text=Mathematik&city=Köln&days=7
```

**Query Parameters:**
- `text` (optional): Search in title and school name
- `subject` (optional): Filter by subject area
- `city` (optional): Filter by city
- `days` (optional): Only jobs from last N days
- `isActive` (optional): Filter by active status (true/false)

**Example:**
```bash
curl "http://localhost:3000/api/jobs?subject=Deutsch&city=Dortmund"
```

### Get Single Job

```bash
GET /api/jobs/:id
```

Returns a single job by ID.

### Get All Alerts

```bash
GET /api/alerts
```

Optional query parameter: `email` to filter by email address.

```bash
GET /api/alerts?email=user@example.com
```

### Create Alert

```bash
POST /api/alerts
Content-Type: application/json

{
  "email": "user@example.com",
  "criteria": {
    "subject": "Mathematik",
    "city": "Köln"
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/alerts \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@example.com",
    "criteria": {
      "subject": "Deutsch",
      "city": "Düsseldorf"
    }
  }'
```

### Delete Alert

```bash
DELETE /api/alerts/:id
```

### Manually Trigger Alert Processing

```bash
POST /api/alerts/process
```

Processes all alerts and sends emails immediately (useful for testing).

## 🧪 Testing

### Test Scraper

Run the scraper once manually:

```bash
npm run scrape:once
```

### Test Email

You can test email sending by creating an alert and triggering manual processing:

```bash
# Create an alert
curl -X POST http://localhost:3000/api/alerts \
  -H "Content-Type: application/json" \
  -d '{"email":"your@email.com","criteria":{}}'

# Trigger processing
curl -X POST http://localhost:3000/api/alerts/process
```

## ⏰ Scheduler

The application runs a daily cron job (configurable via `SCRAPE_CRON_SCHEDULE`) that:

1. Scrapes new job postings from Stella portal
2. Updates the database (new, updated, inactive jobs)
3. Processes all alerts
4. Sends email notifications for matching jobs

**Default schedule**: `0 5 * * *` (5:00 AM daily)

**Cron format**: `minute hour day month weekday`

Examples:
- `0 5 * * *` - Every day at 5:00 AM
- `0 9 * * 1` - Every Monday at 9:00 AM
- `0 */6 * * *` - Every 6 hours

## 🗄️ Database

The application uses SQLite with Prisma ORM.

### Prisma Commands

```bash
# Generate Prisma Client
npm run prisma:generate

# Create a migration
npm run prisma:migrate

# Open Prisma Studio (database GUI)
npm run prisma:studio
```

### Schema

**Job Model:**
- `externalId`: Unique identifier from Stella
- `title`: Job title
- `school`: School name
- `city`: Location
- `subject`: Subject area
- `url`: Link to posting
- `isActive`: Whether job is still available
- `firstSeen`/`lastSeen`: Tracking timestamps

**Alert Model:**
- `email`: Notification recipient
- `criteria`: JSON search criteria
- `lastNotified`: Last notification timestamp
- `isActive`: Whether alert is active

## 🐛 Troubleshooting

### Scraper Not Finding Jobs

1. Check if `STELLA_JOBS_URL` is correct
2. Update CSS selectors in `src/scraper/stellaScraper.ts`
3. Run scraper with headless=false to see browser:
   ```env
   SCRAPER_HEADLESS=false
   ```
4. Check browser console for errors

### Email Not Sending

1. Verify SMTP credentials in `.env`
2. Check if firewall blocks SMTP port
3. For Gmail, ensure you're using an App Password
4. Test with the manual alert processing endpoint

### Database Errors

1. Delete `dev.db` and run migrations again:
   ```bash
   rm dev.db
   npx prisma migrate dev
   ```

## 📄 License

MIT

## 👨‍💻 Development Notes

### TODO: Customization Required

Before using in production, you **must** customize:

1. ✅ **Stella Portal URL**: Update `STELLA_JOBS_URL` in `.env`
2. ✅ **CSS Selectors**: Update all selectors in `src/scraper/stellaScraper.ts`
3. ✅ **Pagination Logic**: Implement if portal has multiple pages
4. ✅ **Email Templates**: Customize email content in `src/services/emailService.ts`
5. ✅ **CORS Settings**: Configure allowed origins in `src/server.ts` for production

### Code Quality

The codebase follows TypeScript best practices:
- Strict type checking enabled
- Zod for runtime validation
- Error handling throughout
- Singleton patterns for services
- Graceful shutdown handling

## 🤝 Contributing

Feel free to submit issues or pull requests to improve the application.

---

**Built with ❤️ for NRW teachers**
