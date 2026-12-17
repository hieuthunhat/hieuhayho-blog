import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <Card className="mx-auto max-w-md">
      <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
        <p className="text-base text-blue-950">This page doesn't exist.</p>
        <Button asChild>
          <Link to="/">back home</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
