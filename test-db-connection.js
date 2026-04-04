// Test database connection
const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '12345',
    database: process.env.DB_NAME || 'job_tracker',
    port: process.env.DB_PORT || 3306
};

async function testConnection() {
    console.log('🔍 Testing database connection...\n');
    console.log('Configuration:');
    console.log(`  Host: ${dbConfig.host}`);
    console.log(`  Port: ${dbConfig.port}`);
    console.log(`  User: ${dbConfig.user}`);
    console.log(`  Database: ${dbConfig.database}`);
    console.log(`  Password: ${dbConfig.password ? '***' : 'NOT SET'}\n`);

    let connection;
    
    try {
        // Try to connect without database first
        console.log('Step 1: Testing MySQL server connection...');
        const serverConfig = { ...dbConfig };
        delete serverConfig.database;
        
        connection = await mysql.createConnection(serverConfig);
        console.log('✅ MySQL server is reachable\n');
        
        // Check if database exists
        console.log('Step 2: Checking if database exists...');
        const [databases] = await connection.execute(
            `SHOW DATABASES LIKE '${dbConfig.database}'`
        );
        
        if (databases.length === 0) {
            console.log(`⚠️  Database '${dbConfig.database}' does not exist`);
            console.log(`\nCreating database '${dbConfig.database}'...`);
            await connection.execute(`CREATE DATABASE ${dbConfig.database}`);
            console.log(`✅ Database '${dbConfig.database}' created successfully\n`);
        } else {
            console.log(`✅ Database '${dbConfig.database}' exists\n`);
        }
        
        await connection.end();
        
        // Now connect to the database
        console.log('Step 3: Connecting to database...');
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Connected to database successfully\n');
        
        // Test query
        console.log('Step 4: Testing query...');
        const [result] = await connection.execute('SELECT 1 as test');
        console.log('✅ Query executed successfully\n');
        
        // Check tables
        console.log('Step 5: Checking tables...');
        const [tables] = await connection.execute('SHOW TABLES');
        
        if (tables.length === 0) {
            console.log('⚠️  No tables found in database');
            console.log('   Run your server to create tables automatically\n');
        } else {
            console.log(`✅ Found ${tables.length} tables:`);
            tables.forEach(table => {
                const tableName = Object.values(table)[0];
                console.log(`   - ${tableName}`);
            });
            console.log('');
        }
        
        console.log('🎉 All database checks passed!');
        console.log('   Your database connection is working correctly.\n');
        
    } catch (error) {
        console.error('\n❌ Database connection failed!\n');
        console.error('Error details:');
        console.error(`  Code: ${error.code}`);
        console.error(`  Message: ${error.message}`);
        console.error(`  SQL State: ${error.sqlState || 'N/A'}\n`);
        
        // Provide helpful suggestions
        console.log('💡 Troubleshooting suggestions:\n');
        
        if (error.code === 'ECONNREFUSED') {
            console.log('  1. Make sure MySQL is running:');
            console.log('     - Windows: Check Services or XAMPP/WAMP');
            console.log('     - Mac: brew services start mysql');
            console.log('     - Linux: sudo systemctl start mysql\n');
            console.log('  2. Check if MySQL is listening on port 3306:');
            console.log('     netstat -an | findstr :3306\n');
        } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log('  1. Check your MySQL username and password');
            console.log('  2. Update your .env file with correct credentials');
            console.log('  3. Try connecting with MySQL Workbench to verify credentials\n');
        } else if (error.code === 'ER_BAD_DB_ERROR') {
            console.log('  1. The database does not exist');
            console.log('  2. Create it manually or let the script create it\n');
        } else {
            console.log('  1. Check your .env file configuration');
            console.log('  2. Verify MySQL is installed and running');
            console.log('  3. Check firewall settings\n');
        }
        
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

testConnection();
