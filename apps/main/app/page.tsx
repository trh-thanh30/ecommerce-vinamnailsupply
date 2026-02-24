import { Button } from '@repo/ui/button';

export default function Page() {
  return (
    <div className="flex items-center justify-center h-screen">
      <Button variant="default" type="submit" className="rounded-xs cursor-pointer" size="lg">
        Sign in
      </Button>
    </div>
  );
}
