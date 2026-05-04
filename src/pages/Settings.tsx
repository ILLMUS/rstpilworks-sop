import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import SlaDefaultsEditor from "@/components/admin/SlaDefaultsEditor";
import ApiKeyManager from "@/components/admin/ApiKeyManager";

export default function Settings() {
  const { profile, roles, isAdmin, hasRole } = useAuth();
  const isSuperAdmin = hasRole("super_admin");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="font-heading text-2xl font-bold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="text-muted-foreground">Name</p>
            <p className="font-medium">{profile?.full_name}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Email</p>
            <p className="font-medium">{profile?.email}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Roles</p>
            <div className="flex flex-wrap gap-1 pt-1">
              {roles.map((r) => (
                <Badge key={r} variant="outline">{ROLE_LABELS[r]}</Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {isSuperAdmin && <ApiKeyManager />}
      {isAdmin && <SlaDefaultsEditor />}
    </div>
  );
}
