import type { WorkspaceMember } from '@/services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface MembersTabProps {
  members: WorkspaceMember[];
}

function getRoleBadgeVariant(role: string) {
  switch (role) {
    case 'OWNER': return 'default';
    case 'ADMIN': return 'secondary';
    default: return 'outline';
  }
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function MembersTab({ members }: MembersTabProps) {
  return (
    <Card className="bg-card/70 border-border">
      <CardHeader>
        <CardTitle>Team Members</CardTitle>
        <CardDescription className="text-muted-foreground">
          People who have access to this workspace
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {members.map((member) => (
            <div key={member.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/40">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-indigo-600 text-primary-foreground">
                    {getInitials(member.userDisplayName)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{member.userDisplayName}</p>
                  <p className="text-sm text-muted-foreground">{member.userEmail}</p>
                </div>
              </div>
              <Badge variant={getRoleBadgeVariant(member.role)}>{member.role}</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

