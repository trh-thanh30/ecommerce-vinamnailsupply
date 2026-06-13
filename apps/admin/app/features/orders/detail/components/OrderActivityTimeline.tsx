import { formatDate } from '@repo/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Clock3 } from 'lucide-react';
import type { OrderActivity } from '../types';
import { activityToneClass } from '../utils';

export function OrderActivityTimeline({ activities }: { activities: OrderActivity[] }) {
  return (
    <Card className="rounded-2xl border-none shadow-xl shadow-gray-200/50 border-b border-b-gray-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
          <Clock3 className="h-4 w-4 text-primary" />
          Activity Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={activity.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${activityToneClass(
                    activity.tone,
                  )}`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-current" />
                </span>
                {index < activities.length - 1 ? (
                  <span className="mt-1 h-full min-h-10 w-px bg-border" />
                ) : null}
              </div>
              <div className="min-w-0 pb-1">
                <p className="md:text-base text-sm  font-semibold text-gray-900">
                  {activity.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {activity.description}
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                  {formatDate(activity.timestamp, { showTime: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
