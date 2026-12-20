import { Moon, Sun } from 'lucide-react';
import { Button } from './ui/button';

function toggle() {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', dark ? 'dark' : 'light');
}

export function ThemeToggle() {
  const label = 'Switch between light and dark mode';
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} title={label} onClick={toggle}>
      <Sun aria-hidden className="hidden dark:block" />
      <Moon aria-hidden className="dark:hidden" />
    </Button>
  );
}
