import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Bell, Search, UserCircle } from 'lucide-react';

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b bg-background/95 px-6 backdrop-blur transition-all">
      <div className="flex flex-1 items-center gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input type="search" placeholder="Search..." className="pl-8 bg-muted/50 border-none" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground hover:text-primary transition-colors"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-destructive"></span>
        </Button>
        <div className="flex items-center gap-2 pl-2">
          <div className="flex flex-col items-end mr-1">
            <span className="text-sm font-semibold leading-none">Admin User</span>
            <span className="text-xs text-muted-foreground">System Administrator</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full ring-offset-background transition-shadow hover:ring-2 hover:ring-ring"
          >
            <UserCircle className="h-7 w-7 text-muted-foreground" />
          </Button>
        </div>
      </div>
    </header>
  );
}
