const fs = require('fs');
const glob = require('glob');

function getFiles(dir, files = []) {
  const fileList = fs.readdirSync(dir);
  for (const file of fileList) {
    const name = `${dir}/${file}`;
    if (fs.statSync(name).isDirectory()) {
      getFiles(name, files);
    } else if (name.endsWith('.tsx') || name.endsWith('.ts')) {
      files.push(name);
    }
  }
  return files;
}

const toSnakeCase = str => str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`).replace(/^_/, '');

const files = getFiles('src');
for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;
  
  // Find lucide imports
  const importRegex = /import\s+({[^}]+})\s+from\s+['"]lucide-react['"];?/g;
  let match;
  const iconsToReplace = new Set();
  
  if (content.includes('lucide-react')) {
    while ((match = importRegex.exec(content)) !== null) {
      const importedStr = match[1];
      const items = importedStr.replace(/[{}]/g, '').split(',').map(s => s.trim()).filter(Boolean);
      items.forEach(i => {
        const parts = i.split(' as ');
        iconsToReplace.add(parts.length > 1 ? parts[1].trim() : parts[0].trim());
      });
    }

    if (iconsToReplace.size > 0) {
      // remove lucide imports
      content = content.replace(importRegex, '');

      // Check if we need to add Icon import
      if (!content.includes("from '@/components/ui/icon'") && !content.includes('from "../components/ui/icon"')) {
        content = `import { Icon } from '@/components/ui/icon';\n` + content;
      }

      iconsToReplace.forEach(iconName => {
        const snake = toSnakeCase(iconName);
        
        // self closing
        // e.g. <Settings className="w-4 h-4" />
        const selfClosingRegex = new RegExp(`<${iconName}\\s*([^>]*?)\\s*/>`, 'g');
        content = content.replace(selfClosingRegex, (m, props) => {
          return `<Icon name="${snake}" ${props}/>`;
        });

        // open/close
        const openCloseRegex = new RegExp(`<${iconName}\\s*([^>]*?)>(.*?)</${iconName}>`, 'gs');
        content = content.replace(openCloseRegex, (m, props, children) => {
          return `<Icon name="${snake}"${props}>${children}</Icon>`;
        });
        
        // Sometimes it's passed as a prop, e.g., icon={Home} or icon: Home
        // Very risky to regex replace that. But let's replace exact word matches
        // For menu items, e.g. { title: "Home", icon: Home }
        const propRegex = new RegExp(`(?<![A-Za-z0-9_])${iconName}(?![A-Za-z0-9_])`, 'g');
        // We only want to replace it if it's used as a value or prop
        // We will leave it for manual fix if tsc fails, or we can replace it with `<Icon name="${snake}" />` or a wrapper
        // Since we don't know the exact use case, replacing it everywhere might break variables.
        // Let's replace ONLY object properties assignment `icon: Home` -> `icon: () => <Icon name="${snake}" />`
        content = content.replace(new RegExp(`icon:\\s*${iconName}(?![A-Za-z0-9_])`, 'g'), `icon: (props?: any) => <Icon name="${snake}" {...props} />`);
        
        // Also replace `<Icon name="..." icon={Settings} />` etc.
      });

      fs.writeFileSync(file, content);
      console.log(`Updated ${file}`);
    }
  }
}
