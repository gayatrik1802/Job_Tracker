// Simple CSS validation script
const fs = require('fs');
const path = require('path');

console.log('🎨 Validating CSS file...\n');

const cssPath = path.join(__dirname, 'public', 'css', 'style.css');

try {
    const cssContent = fs.readFileSync(cssPath, 'utf8');
    
    // Check for basic syntax issues
    const openBraces = (cssContent.match(/{/g) || []).length;
    const closeBraces = (cssContent.match(/}/g) || []).length;
    
    console.log(`📊 CSS Statistics:`);
    console.log(`   File size: ${(cssContent.length / 1024).toFixed(2)} KB`);
    console.log(`   Open braces: ${openBraces}`);
    console.log(`   Close braces: ${closeBraces}`);
    
    if (openBraces === closeBraces) {
        console.log('✅ Braces are balanced');
    } else {
        console.log('❌ Braces are NOT balanced - this will cause CSS issues');
    }
    
    // Check for common issues
    const issues = [];
    
    if (cssContent.includes('url(./bgmain.png)')) {
        issues.push('❌ References missing bgmain.png');
    }
    
    if (cssContent.includes('url(./Screenshot\\ 2025')) {
        issues.push('❌ Has escaped backslashes in URL');
    }
    
    // Check for duplicate selectors
    const selectors = cssContent.match(/^[^{]*{/gm) || [];
    const duplicates = selectors.filter((item, index) => selectors.indexOf(item) !== index);
    
    if (duplicates.length > 0) {
        issues.push(`⚠️  Found ${duplicates.length} potential duplicate selectors`);
    }
    
    console.log('\n🔍 Issues found:');
    if (issues.length === 0) {
        console.log('✅ No major issues detected');
    } else {
        issues.forEach(issue => console.log(`   ${issue}`));
    }
    
    console.log('\n💡 To fix CSS display issues:');
    console.log('   1. Hard refresh browser: Ctrl + Shift + R');
    console.log('   2. Clear browser cache');
    console.log('   3. Check browser console (F12) for errors');
    console.log('   4. Restart server: npm start');
    
} catch (error) {
    console.error('❌ Error reading CSS file:', error.message);
}