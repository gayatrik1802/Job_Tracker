const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
    console.log('🗄️  Setting up Job Tracker Database...\n');

    // Database configuration
    const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '12345',
        port: process.env.DB_PORT || 3306
    };

    try {
        // Connect to MySQL server (without specifying database)
        const connection = await mysql.createConnection({
            ...dbConfig,
            multipleStatements: true
        });

        console.log('✅ Connected to MySQL server');

        // Create database if it doesn't exist
        const dbName = process.env.DB_NAME || 'job_tracker';
        await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
        console.log(`✅ Database '${dbName}' created/verified`);

        // Use the database
        await connection.execute(`USE ${dbName}`);

        // Create tables
        const createUsersTable = `
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                email VARCHAR(120) UNIQUE NOT NULL,
                password VARCHAR(200) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;

        const createJobsTable = `
            CREATE TABLE IF NOT EXISTS jobs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(120) NOT NULL,
                company VARCHAR(120) NOT NULL,
                link VARCHAR(500) NOT NULL,
                deadline DATETIME,
                status VARCHAR(20) NOT NULL,
                slot INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                user_id INT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;

        await connection.execute(createUsersTable);
        console.log('✅ Users table created/verified');

        await connection.execute(createJobsTable);
        console.log('✅ Jobs table created/verified');

        // Create indexes for better performance
        await connection.execute('CREATE INDEX IF NOT EXISTS idx_user_id ON jobs(user_id)');
        await connection.execute('CREATE INDEX IF NOT EXISTS idx_slot ON jobs(slot)');
        await connection.execute('CREATE INDEX IF NOT EXISTS idx_email ON users(email)');
        console.log('✅ Database indexes created');

        await connection.end();
        console.log('\n🎉 Database setup completed successfully!');
        console.log('\n📝 Next steps:');
        console.log('1. Start the Python parser service: python parser_service.py');
        console.log('2. Start the Node.js application: npm start');
        console.log('3. Or run both services: npm run start-all');

    } catch (error) {
        console.error('❌ Database setup failed:', error.message);
        console.log('\n🔧 Troubleshooting:');
        console.log('1. Make sure MySQL server is running');
        console.log('2. Check your database credentials in .env file');
        console.log('3. Ensure you have proper permissions to create databases');
        process.exit(1);
    }
}

// Run setup if this file is executed directly
if (require.main === module) {
    setupDatabase();
}

module.exports = setupDatabase; 