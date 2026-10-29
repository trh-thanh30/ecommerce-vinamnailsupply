import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Badge } from '@/app/components/Badge';
import { History, Plus, Pencil, Trash2, Zap, AlertCircle } from 'lucide-react';
import { cn } from '@repo/ui/lib/utils';

type ActivityType = 'CREATE' | 'UPDATE' | 'DELETE' | 'SYSTEM' | 'ALERT';

interface Activity {
  admin: string;
  action: string;
  time: string;
  type: ActivityType;
}

const activities: Activity[] = [
  {
    admin: 'Alex Chen',
    action: 'Updated price for "Leather Handbag"',
    time: '12 mins ago',
    type: 'UPDATE',
  },
  {
    admin: 'Sarah Smith',
    action: 'Created new coupon "SUMMER20"',
    time: '1 hour ago',
    type: 'CREATE',
  },
  {
    admin: 'System',
    action: 'Automated inventory sync completed',
    time: '3 hours ago',
    type: 'SYSTEM',
  },
  {
    admin: 'Alex Chen',
    action: 'Deleted draft product "Test Item"',
    time: '4 hours ago',
    type: 'DELETE',
  },
  {
    admin: 'Insight',
    action: '"Professional Camera" is trending up 25%',
    time: '5 hours ago',
    type: 'SYSTEM',
  },
];

const config = {
  CREATE: { icon: Plus, color: 'text-emerald-600', bg: 'bg-emerald-100', dot: 'bg-emerald-500' },
  UPDATE: { icon: Pencil, color: 'text-blue-600', bg: 'bg-blue-100', dot: 'bg-blue-500' },
  DELETE: { icon: Trash2, color: 'text-red-600', bg: 'bg-red-100', dot: 'bg-red-500' },
  SYSTEM: { icon: Zap, color: 'text-indigo-600', bg: 'bg-indigo-100', dot: 'bg-indigo-500' },
  ALERT: { icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-100', dot: 'bg-amber-500' },
};

export function AdminActivityLog() {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Activity & Insights</CardTitle>
        <History className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        <div className="relative space-y-6 before:absolute before:left-[17px] before:top-2 before:h-[calc(100%-12px)] before:w-px before:bg-border">
          {activities.map((log, index) => {
            const itemConfig = config[log.type];
            return (
              <div
                key={index}
                className="group relative flex items-start gap-4 pl-0 transition-all duration-200"
              >
                <div
                  className={cn(
                    'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-4 border-background shadow-sm transition-transform group-hover:scale-110',
                    itemConfig.bg,
                  )}
                >
                  <itemConfig.icon className={cn('h-4 w-4', itemConfig.color)} />
                </div>

                <div className="flex flex-1 flex-col gap-1 py-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <p className="text-sm leading-none">
                      <span className="font-semibold text-foreground">{log.admin}</span>
                    </p>
                    <Badge
                      variant="outline"
                      className={cn(
                        'h-4 px-1.5 text-[9px] uppercase tracking-tighter font-bold border-none',
                        itemConfig.bg,
                        itemConfig.color,
                      )}
                    >
                      {log.type}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground leading-snug">{log.action}</p>

                  <time className="text-[10px] text-muted-foreground/60 font-medium italic">
                    {log.time}
                  </time>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
