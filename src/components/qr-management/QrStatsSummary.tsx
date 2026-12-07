'use client';

import { Users, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function QrStatsSummary({
  participantCount,
  staffCount,
}: {
  participantCount: number;
  staffCount: number;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Total Participants
            </p>
            <p className="text-2xl font-bold">{participantCount}</p>
          </div>
        </CardContent>
      </Card>
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full">
            <ShieldAlert className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Total Staff
            </p>
            <p className="text-2xl font-bold">{staffCount}</p>
          </div>
        </CardContent>
      </Card>
      <Card className="bg-primary/5 border-primary/20 text-primary-foreground bg-primary">
        <CardContent className="p-6 flex items-center gap-4">
          <div className="p-3 bg-white/20 rounded-full text-white">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-primary-foreground/80 uppercase tracking-wider">
              System Status
            </p>
            <p className="text-2xl font-bold">Ready</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
