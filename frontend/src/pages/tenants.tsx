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
import { Building2, Plus, MoreVertical, Loader2, Trash2, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { GET_TENANTS } from '@/graphql/queries';
import { CREATE_TENANT, UPDATE_TENANT, DELETE_TENANT } from '@/graphql/mutations';
import { TenantType } from '@/types/graphql-types';
import { safeFormatDate } from '@/utils/format-date';
import { extractGraphQLError, getErrorTitle } from '@/lib/error-handler';
import { APP_NAME } from "@/utils/app-config";

interface Tenant {
  id: string;
  registration_code: string;
  name: string;
  type: TenantType;
  created_at: string;
}

const Tenants = () => {
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<TenantType>(TenantType.HOTEL);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<TenantType>(TenantType.HOTEL);

  const { data, loading, error, refetch } = useQuery<{ tenants: Tenant[] }>(GET_TENANTS);
  const [createTenant, { loading: creating }] = useMutation(CREATE_TENANT);
  const [updateTenant, { loading: updating }] = useMutation(UPDATE_TENANT);
  const [deleteTenant, { loading: deleting }] = useMutation(DELETE_TENANT);

  const tenants = data?.tenants || [];

  const handleCreateTenant = async () => {
    if (!newCode || !newName) {
      toast({
        title: 'Validation Error',
        description: 'Registration code and name are required',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createTenant({
        variables: {
          code: newCode,
          name: newName,
          type: newType,
        },
      });

      toast({
        title: 'Tenant Created',
        description: `Tenant ${newName} has been created successfully`,
      });

      setCreateDialogOpen(false);
      setNewCode('');
      setNewName('');
      setNewType(TenantType.HOTEL);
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

  const handleCloseCreateDialog = (open: boolean) => {
    if (!open) {
      setCreateDialogOpen(false);
      setNewCode('');
      setNewName('');
      setNewType(TenantType.HOTEL);
    } else {
      setCreateDialogOpen(true);
    }
  };

  const handleUpdateTenant = async () => {
    if (!selectedTenant) return;

    try {
      await updateTenant({
        variables: {
          id: selectedTenant.id,
          name: editName,
          type: editType,
        },
      });

      toast({
        title: 'Tenant Updated',
        description: `${selectedTenant.name} has been updated successfully`,
      });

      setEditDialogOpen(false);
      setSelectedTenant(null);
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

  const handleDeleteTenant = async () => {
    if (!selectedTenant) return;

    try {
      await deleteTenant({
        variables: {
          id: selectedTenant.id,
        },
      });

      toast({
        title: 'Tenant Deleted',
        description: `${selectedTenant.name} has been deleted`,
      });

      setDeleteDialogOpen(false);
      setSelectedTenant(null);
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

  const openEditDialog = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setEditName(tenant.name);
    setEditType(tenant.type);
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setDeleteDialogOpen(true);
  };

  const getTenantTypeLabel = (type: TenantType) => {
    switch (type) {
      case TenantType.HOTEL:
        return 'Hotel';
      case TenantType.PARKING_LOT:
        return 'Parking Lot';
      case TenantType.SHOPPING_MALL:
        return 'Shopping Mall';
      default:
        return type;
    }
  };

  return (
    <MainLayout>
      <div className="p-6 lg:p-8 space-y-6 pt-16 lg:pt-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold">
              Tenant Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage all tenants in the system (Super Admin Only)
            </p>
          </div>
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Tenant
          </Button>
        </div>

        {/* Tenants Table */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Tenants ({tenants.length})
            </CardTitle>
            <CardDescription>
              View and manage all tenants in the system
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
                  Error loading tenants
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
            ) : tenants.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No tenants found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Registration Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tenants.map((tenant) => (
                    <TableRow key={tenant.id}>
                      {/* <TableCell className="font-medium font-mono"> */}
                      <TableCell>
                        {tenant.registration_code}
                      </TableCell>
                      <TableCell>
                        {tenant.name || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {getTenantTypeLabel(tenant.type)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {safeFormatDate(
                          tenant.created_at,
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
                                  tenant
                                )
                              }
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Edit Tenant
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                openDeleteDialog(
                                  tenant
                                )
                              }
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete Tenant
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

        {/* Create Tenant Dialog */}
        <Dialog
          open={createDialogOpen}
          onOpenChange={handleCloseCreateDialog}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Tenant</DialogTitle>
              <DialogDescription>
                Add a new tenant to the system. A default admin user can be created separately.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="code">Registration Code *</Label>
                <Input
                  id="code"
                  value={newCode}
                  onChange={(e) =>
                    setNewCode(e.target.value)
                  }
                  placeholder="HOTEL001"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={`${APP_NAME} Tenant`}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <Select
                  value={newType}
                  onValueChange={(value) =>
                    setNewType(value as TenantType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TenantType.HOTEL}>
                      Hotel
                    </SelectItem>
                    <SelectItem value={TenantType.PARKING_LOT}>
                      Parking Lot
                    </SelectItem>
                    <SelectItem value={TenantType.SHOPPING_MALL}>
                      Shopping Mall
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleCloseCreateDialog(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateTenant}
                disabled={creating}
              >
                {creating && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Create Tenant
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Tenant Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Tenant</DialogTitle>
              <DialogDescription>
                Update tenant information for {selectedTenant?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder={`${APP_NAME} Tenant`}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-type">Type</Label>
                <Select
                  value={editType}
                  onValueChange={(value) =>
                    setEditType(value as TenantType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TenantType.HOTEL}>
                      Hotel
                    </SelectItem>
                    <SelectItem value={TenantType.PARKING_LOT}>
                      Parking Lot
                    </SelectItem>
                    <SelectItem value={TenantType.SHOPPING_MALL}>
                      Shopping Mall
                    </SelectItem>
                  </SelectContent>
                </Select>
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
                onClick={handleUpdateTenant}
                disabled={updating}
              >
                {updating && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Update Tenant
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Tenant Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Tenant</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete{" "}
                {selectedTenant?.name}? This action cannot be
                undone.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <p className="text-sm text-destructive font-medium">
                  ⚠️ Warning: This will permanently delete the
                  tenant. Make sure all users and data are removed first.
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
                onClick={handleDeleteTenant}
                disabled={deleting}
              >
                {deleting && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Delete Tenant
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Tenants;
