import { useQuery, useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserCog, UserPlus, MoreVertical, Loader2, Trash2, Edit, Ban } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { GET_ADMIN_USERS, GET_TENANTS } from '@/graphql/queries';
import { CREATE_ADMIN, UPDATE_ADMIN, DELETE_ADMIN } from '@/graphql/mutations';
import { Role } from '@/types/graphql-types';
import { safeFormatDate } from '@/utils/format-date';
import { extractGraphQLError, getErrorTitle } from '@/lib/error-handler';
import { cn } from '@/lib/utils';

interface AdminUser {
  id: string;
  username: string;
  name?: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  tenant: {
    id: string;
    name: string;
    registration_code: string;
  };
}

interface Tenant {
  id: string;
  registration_code: string;
  name: string;
}

const Admins = () => {
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null);
  const [tenantFilter, setTenantFilter] = useState<string>('all');

  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newTenantId, setNewTenantId] = useState('');
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editTenantId, setEditTenantId] = useState('');

  const { data: adminsData, loading, error, refetch } = useQuery<{ adminUsers: AdminUser[] }>(GET_ADMIN_USERS, {
    variables: {
      tenantId: tenantFilter === 'all' ? undefined : tenantFilter,
    },
  });
  const { data: tenantsData } = useQuery<{ tenants: Tenant[] }>(GET_TENANTS);
  
  const [createAdmin, { loading: creating }] = useMutation(CREATE_ADMIN);
  const [updateAdmin, { loading: updating }] = useMutation(UPDATE_ADMIN);
  const [deleteAdmin, { loading: deleting }] = useMutation(DELETE_ADMIN);

  const admins = adminsData?.adminUsers || [];
  const tenants = tenantsData?.tenants || [];

  const handleCreateAdmin = async () => {
    if (!newUsername || !newPassword || !newTenantId) {
      toast({
        title: 'Validation Error',
        description: 'Username, password, and tenant are required',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: 'Validation Error',
        description: 'Password must be at least 6 characters long',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createAdmin({
        variables: {
          tenantId: newTenantId,
          username: newUsername.trim(),
          password: newPassword.trim(),
          name: newName || null,
          role: Role.ADMIN,
        },
      });

      toast({
        title: 'Admin Created',
        description: `Admin ${newUsername} has been created successfully`,
      });

      setCreateDialogOpen(false);
      setNewUsername('');
      setNewPassword('');
      setNewName('');
      setNewTenantId('');
      refetch();
    } catch (error: unknown) {
      const { message, code } = extractGraphQLError(error);
      toast({
        title: getErrorTitle(code),
        description: message,
        variant: 'destructive',
      });
    }
  };

  const handleUpdateAdmin = async () => {
    if (!selectedAdmin) return;

    try {
      await updateAdmin({
        variables: {
          userId: selectedAdmin.id,
          name: editName,
          username: editUsername ? editUsername.trim() : undefined,
          tenantId: editTenantId || undefined,
          isActive: undefined,
        },
      });

      toast({
        title: 'Admin Updated',
        description: `${selectedAdmin.username} has been updated successfully`,
      });

      setEditDialogOpen(false);
      setSelectedAdmin(null);
      refetch();
    } catch (error: unknown) {
      const { message, code } = extractGraphQLError(error);
      toast({
        title: getErrorTitle(code),
        description: message,
        variant: 'destructive',
      });
    }
  };

  const handleToggleStatus = async (admin: AdminUser) => {
    try {
      await updateAdmin({
        variables: {
          userId: admin.id,
          isActive: !admin.is_active,
        },
      });

      toast({
        title: admin.is_active ? 'Admin Suspended' : 'Admin Activated',
        description: `${admin.username} has been ${admin.is_active ? 'suspended' : 'activated'}`,
      });

      refetch();
    } catch (error: unknown) {
      const { message, code } = extractGraphQLError(error);
      toast({
        title: getErrorTitle(code),
        description: message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteAdmin = async () => {
    if (!selectedAdmin) return;

    try {
      await deleteAdmin({
        variables: {
          userId: selectedAdmin.id,
        },
      });

      toast({
        title: 'Admin Deleted',
        description: `${selectedAdmin.username} has been deleted`,
      });

      setDeleteDialogOpen(false);
      setSelectedAdmin(null);
      refetch();
    } catch (error: unknown) {
      const { message, code } = extractGraphQLError(error);
      toast({
        title: getErrorTitle(code),
        description: message,
        variant: 'destructive',
      });
    }
  };

  const openEditDialog = (admin: AdminUser) => {
    setSelectedAdmin(admin);
    setEditName(admin.name || '');
    setEditUsername(admin.username);
    setEditTenantId(admin.tenant.id);
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (admin: AdminUser) => {
    setSelectedAdmin(admin);
    setDeleteDialogOpen(true);
  };

  return (
    <MainLayout>
      <div className="p-6 lg:p-8 space-y-6 pt-16 lg:pt-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold">
              Admin Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage admin users across all tenants (Super Admin Only)
            </p>
          </div>
          <Button onClick={() => setCreateDialogOpen(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            Create Admin
          </Button>
        </div>

        {/* Filters */}
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="max-w-xs">
              <Select
                value={tenantFilter}
                onValueChange={setTenantFilter}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by tenant" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tenants</SelectItem>
                  {tenants.map((tenant) => (
                    <SelectItem key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Admins Table */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="w-5 h-5" />
              Admin Users ({admins.length})
            </CardTitle>
            <CardDescription>
              View and manage all admin users in the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-destructive font-medium mb-2">
                  Error loading admins
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  {error.message}
                </p>
                <Button
                  onClick={() => refetch()}
                  variant="outline"
                >
                  Try Again
                </Button>
              </div>
            ) : admins.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No admin users found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admins.map((admin) => (
                    <TableRow key={admin.id}>
                      <TableCell className="font-medium">
                        {admin.username}
                      </TableCell>
                      <TableCell>
                        {admin.name || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{admin.tenant.name}</span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {admin.tenant.registration_code}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            admin.is_active
                              ? "default"
                              : "destructive"
                          }
                          className={cn(
                            admin.is_active
                              ? "bg-spot-available/20 text-spot-available"
                              : "bg-spot-occupied/20 text-spot-occupied"
                          )}
                        >
                          {admin.is_active
                            ? "Active"
                            : "Suspended"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {safeFormatDate(
                          admin.created_at,
                          "MMM d, yyyy"
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>
                              Actions
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                openEditDialog(
                                  admin
                                )
                              }
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Edit Admin
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleToggleStatus(
                                  admin
                                )
                              }
                              disabled={updating}
                            >
                              <Ban className="w-4 h-4 mr-2" />
                              {admin.is_active
                                ? "Suspend"
                                : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                openDeleteDialog(
                                  admin
                                )
                              }
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete Admin
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Create Admin Dialog */}
        <Dialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Admin</DialogTitle>
              <DialogDescription>
                Add a new admin user to a tenant. They will be able to manage their tenant's data.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="tenant">Tenant *</Label>
                <Select
                  value={newTenantId}
                  onValueChange={setNewTenantId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a tenant" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name} ({tenant.registration_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  value={newUsername}
                  onChange={(e) =>
                    setNewUsername(e.target.value)
                  }
                  placeholder="admin_user"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <Input
                  id="password"
                  type="password"
                  value={newPassword}
                  onChange={(e) =>
                    setNewPassword(e.target.value)
                  }
                  placeholder="Minimum 6 characters"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Name (Optional)</Label>
                <Input
                  id="name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateAdmin}
                disabled={creating}
              >
                {creating && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Create Admin
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Admin Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Admin</DialogTitle>
              <DialogDescription>
                Update admin information for {selectedAdmin?.username}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-tenant">Tenant</Label>
                <Select
                  value={editTenantId}
                  onValueChange={setEditTenantId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a tenant" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name} ({tenant.registration_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Username</Label>
                <Input
                  id="edit-username"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="admin_user"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdateAdmin}
                disabled={updating}
              >
                {updating && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Update Admin
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Admin Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Admin</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete{" "}
                {selectedAdmin?.username}? This action cannot be
                undone.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <p className="text-sm text-destructive font-medium">
                  ⚠️ Warning: This will permanently delete the
                  admin user and they will no longer be able to access the system.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteAdmin}
                disabled={deleting}
              >
                {deleting && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Delete Admin
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Admins;
