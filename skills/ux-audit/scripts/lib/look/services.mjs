// The outside services that `look` knows by the name of their package or of their variables: what may reach real people.
// Names of companies stand here, in one place, and in no test and no sample.

export const REACH = {
  payments: {
    packages: ['stripe', '@stripe/stripe-js', '@stripe/react-stripe-js', '@stripe/stripe-react-native', 'braintree', 'braintree-web', '@paypal/checkout-server-sdk', '@paypal/react-paypal-js', '@paypal/paypal-server-sdk', 'paypalrestsdk', 'square', '@square/web-sdk',
      '@adyen/api-library', '@adyen/adyen-web', 'razorpay', '@mollie/api-client', 'mollie-api-python', 'paddle-sdk', '@paddle/paddle-js', '@paddle/paddle-node-sdk', '@lemonsqueezy/lemonsqueezy.js', 'authorizenet', 'dj-stripe', 'dj-paddle', 'laravel/cashier', 'stripe/stripe-php',
      'pay', 'django-payments', 'mercadopago', '@checkout.com/checkout-sdk-node', 'checkout-sdk-node', 'react-native-iap', 'react-native-purchases', 'in_app_purchase', 'purchases_flutter', 'flutter_stripe', 'stripity_stripe', 'cardcom', 'payplus', 'tranzila', 'meshulam', 'greeninvoice', '@polar-sh/sdk'],
    variables: /STRIPE|PAYPAL|BRAINTREE|ADYEN|RAZORPAY|MOLLIE|PADDLE|LEMON_?SQUEEZY|MERCADO|CARDCOM|PAYPLUS|TRANZILA|MESHULAM|ISRACARD|PAYME|HYP_|YAAD|BIT_PAY|(^|_)(PAYMENTS?|CLEARING|MERCHANT|CHECKOUT|INVOICES?|BILLING)(_|$)|GREEN_?INVOICE|ICOUNT|MORNING_/i,
  },
  SMS: {
    packages: ['twilio', '@vonage/server-sdk', '@vonage/sms', 'nexmo', 'messagebird', 'plivo', 'sinch', '@sinch/sdk-core', 'telnyx', 'clicksend', 'sns-sms', 'africastalking', '@aws-sdk/client-sns', '@aws-sdk/client-pinpoint-sms-voice-v2', 'vonage', 'laravel/vonage-notification-channel', 'django-sms', 'phony_sms', 'twilio-ruby'],
    variables: /TWILIO|VONAGE|NEXMO|MESSAGEBIRD|PLIVO|SINCH|TELNYX|CLICKSEND|INFORU|SMS4FREE|019SMS|SLNG|GLOBALSMS|(^|_)SMS(_|$)/i,
  },
  mail: {
    packages: ['nodemailer', '@sendgrid/mail', 'sendgrid', 'resend', 'postmark', 'mailgun.js', 'mailgun-js', '@mailchimp/mailchimp_transactional', '@mailchimp/mailchimp_marketing', '@aws-sdk/client-ses', '@aws-sdk/client-sesv2', 'emailjs', '@emailjs/browser', 'mailjet', 'node-mailjet', '@getbrevo/brevo', 'sib-api-v3-sdk', 'django-anymail',
      'flask-mail', 'fastapi-mail', 'phpmailer/phpmailer', 'symfony/mailer', 'resend/resend-php', 'postmark-rails', 'sendgrid-ruby', 'swoosh', 'bamboo', '@react-email/components', 'imapflow', 'loops', '@customerio/cdp-analytics-node'],
    variables: /SENDGRID|RESEND|POSTMARK|MAILGUN|MAILCHIMP|MANDRILL|MAILJET|BREVO|SENDINBLUE|(^|_)SES(_|$)|SMTP|(^|_)(MAIL|MAILER|EMAIL|IMAP)(_|$)/i,
  },
  push: {
    packages: ['web-push', 'firebase-admin', '@react-native-firebase/messaging', 'expo-notifications', 'expo-server-sdk', 'onesignal-node', 'react-onesignal', 'react-native-onesignal', 'apn', '@parse/node-apn', 'pusher', '@pusher/push-notifications-server', 'firebase_messaging', 'onesignal_flutter', 'pywebpush', 'laravel-notification-channels/webpush', 'rpush', '@novu/node', '@knocklabs/node'],
    variables: /VAPID|ONESIGNAL|(^|_)(FCM|APNS?|PUSH)(_|$)|FIREBASE_(ADMIN|PRIVATE|SERVICE)|NOVU|KNOCK_/i,
  },
  WhatsApp: {
    packages: ['whatsapp-web.js', '@whiskeysockets/baileys', 'baileys', '@adiwajshing/baileys', 'venom-bot', 'whatsapp-cloud-api', 'whatsapp', '@green-api/whatsapp-api-client', '@open-wa/wa-automate', 'pywhatkit', 'heyoo', 'netflie/whatsapp-cloud-api'],
    variables: /WHATSAPP|(^|_)(WABA|WA)_|GREEN_?API|DIALOG_?360|360DIALOG/i,
  },
  'chat and social': {
    packages: ['@slack/web-api', '@slack/webhook', '@slack/bolt', 'discord.js', 'telegraf', 'node-telegram-bot-api', 'grammy', 'python-telegram-bot', 'aiogram', 'discord.py', 'slack-sdk', 'slack_sdk', 'twitter-api-v2', 'tweepy', 'intercom-client'],
    variables: /SLACK|DISCORD|TELEGRAM|INTERCOM|(^|_)(META|FACEBOOK|INSTAGRAM)_.*TOKEN/i,
  },
  webhooks: { packages: ['svix'], variables: /WEBHOOK|ZAPIER|(^|_)MAKE_HOOK|HOOK_URL/i },
};

export const SIGN_IN = {
  packages: {
    'next-auth': 'NextAuth', '@auth/core': 'Auth.js', '@auth/sveltekit': 'Auth.js', '@clerk/nextjs': 'Clerk, an outside service', '@clerk/clerk-react': 'Clerk, an outside service', '@clerk/clerk-expo': 'Clerk, an outside service', '@auth0/nextjs-auth0': 'Auth0, an outside service', '@auth0/auth0-react': 'Auth0, an outside service',
    'better-auth': 'Better Auth', lucia: 'Lucia', passport: 'Passport', '@supabase/auth-helpers-nextjs': 'Supabase Auth, an outside service', '@supabase/ssr': 'Supabase Auth, an outside service', '@workos-inc/node': 'WorkOS, an outside service', '@kinde-oss/kinde-auth-nextjs': 'Kinde, an outside service',
    '@azure/msal-browser': 'Microsoft, an outside service', '@azure/msal-react': 'Microsoft, an outside service', 'keycloak-js': 'Keycloak', '@react-oauth/google': 'Google, an outside service', 'google-auth-library': 'Google, an outside service', 'aws-amplify': 'AWS Amplify, an outside service', 'amazon-cognito-identity-js': 'Cognito, an outside service',
    '@simplewebauthn/server': 'passkeys', 'django-allauth': 'django-allauth', dj_rest_auth: 'dj-rest-auth', 'dj-rest-auth': 'dj-rest-auth', 'djangorestframework-simplejwt': 'tokens of Django REST', 'flask-login': 'Flask-Login', 'fastapi-users': 'FastAPI Users', authlib: 'Authlib', devise: 'Devise', omniauth: 'OmniAuth',
    'laravel/breeze': 'Laravel Breeze', 'laravel/fortify': 'Laravel Fortify', 'laravel/jetstream': 'Laravel Jetstream', 'laravel/sanctum': 'Laravel Sanctum', 'laravel/socialite': 'Laravel Socialite', 'expo-auth-session': 'an outside service, by Expo', firebase_auth: 'Firebase Auth, an outside service', '@react-native-firebase/auth': 'Firebase Auth, an outside service',
  },
  hashing: ['bcrypt', 'bcryptjs', 'argon2', '@node-rs/argon2', '@node-rs/bcrypt', 'argon2-cffi', 'passlib', 'scrypt-kdf'],
  variables: /(^|_)(AUTH|OAUTH|OIDC|SAML|CLERK|AUTH0|NEXTAUTH|SUPABASE|COGNITO|JWT|SESSION)(_|$)/i,
};

export const DATABASE = {
  packages: {
    '@prisma/client': 'Prisma', prisma: 'Prisma', 'drizzle-orm': 'Drizzle', typeorm: 'TypeORM', sequelize: 'Sequelize', knex: 'Knex', kysely: 'Kysely', pg: 'PostgreSQL', postgres: 'PostgreSQL', '@neondatabase/serverless': 'PostgreSQL at Neon', '@vercel/postgres': 'PostgreSQL at Vercel', '@electric-sql/pglite': 'PGlite, in the process itself', mysql2: 'MySQL', mysql: 'MySQL',
    'better-sqlite3': 'SQLite', sqlite3: 'SQLite', '@libsql/client': 'libSQL', mongodb: 'MongoDB', mongoose: 'MongoDB', '@supabase/supabase-js': 'Supabase, an outside service', firebase: 'Firebase, an outside service', 'firebase-admin': 'Firebase, an outside service', convex: 'Convex, an outside service', ioredis: 'Redis', redis: 'Redis', '@planetscale/database': 'PlanetScale, an outside service',
    psycopg2: 'PostgreSQL', 'psycopg2-binary': 'PostgreSQL', psycopg: 'PostgreSQL', asyncpg: 'PostgreSQL', sqlalchemy: 'SQLAlchemy', pymongo: 'MongoDB', mysqlclient: 'MySQL', supabase: 'Supabase, an outside service', cloud_firestore: 'Firestore, an outside service', sqflite: 'SQLite on the phone', 'expo-sqlite': 'SQLite on the phone', '@nozbe/watermelondb': 'WatermelonDB on the phone', postgrex: 'PostgreSQL', ecto_sql: 'Ecto',
  },
  images: { postgres: 'PostgreSQL', postgis: 'PostgreSQL', mysql: 'MySQL', mariadb: 'MariaDB', mongo: 'MongoDB', redis: 'Redis', mssql: 'SQL Server', cockroach: 'CockroachDB', supabase: 'Supabase' },
};

/** Stand-ins that catch what would have gone out. */
export const CATCHERS = { mailhog: 'MailHog catches the mail', mailpit: 'Mailpit catches the mail', maildev: 'MailDev catches the mail', mailcatcher: 'MailCatcher catches the mail', 'stripe-mock': 'a stand-in for the payments', localstack: 'LocalStack stands in for the cloud', wiremock: 'WireMock answers in place of outside services' };

/** Addresses that stand in config files and lead to no customer: schemas, registries, documentation. */
export const NOT_AN_ADDRESS = /(^|\.)(schema\.org|json-schema\.org|schemastore\.(org|com)|w3\.org|npmjs\.(org|com)|yarnpkg\.com|pypi\.org|pythonhosted\.org|rubygems\.org|packagist\.org|crates\.io|pub\.dev|github\.com|githubusercontent\.com|gitlab\.com|bitbucket\.org|nextjs\.org|vitejs\.dev|vite\.dev|tailwindcss\.com|eslint\.org|prettier\.io|typescriptlang\.org|playwright\.dev|cypress\.io|turbo\.build|turborepo\.com|ui\.shadcn\.com|opensource\.org|apache\.org|gnu\.org|mozilla\.org|shopify\.dev|djangoproject\.com|laravel\.com|rubyonrails\.org|expo\.dev|flutter\.dev|android\.com|maven\.org|gradle\.org|unpkg\.com|jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|biomejs\.dev|tauri\.app|nuget\.org|microsoft\.com\/.*)$/i;
