import { useQuery, useMutation } from '@apollo/client/react';
import { useState, useEffect } from 'react';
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
import { Users as UsersIcon, UserPlus, MoreVertical, Search, Loader2, Shield, Ban, Trash2, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useDebounce } from '@/hooks/use-debounce';
import { GET_USERS } from '@/graphql/queries';
import { CREATE_USER, UPDATE_USER, UPDATE_USER_STATUS, DELETE_USER } from '@/graphql/mutations';
import { Role, UsersResponse, User, UserFilters } from '@/types/graphql-types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { extractGraphQLError, getErrorTitle } from '@/lib/error-handler';
import { safeFormatDate } from '@/utils/format-date';
import { TablePagination } from '@/components/ui/table-pagination';

const Users = () => {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<Role>(Role.FRONT_DESK);
  
  const [editUsername, setEditUsername] = useState('');
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<Role>(Role.FRONT_DESK);

  // Build filters object
  const filters: UserFilters = {};
  if (debouncedSearchQuery) filters.search = debouncedSearchQuery;
  if (roleFilter !== 'all') filters.role = roleFilter as Role;
  if (statusFilter !== 'all') filters.status = statusFilter;

  const { data, loading, error, refetch } = useQuery<{ users: UsersResponse }>(GET_USERS, {
    variables: {
      page,
      pageSize,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
    },
  });
  const [createUser, { loading: creating }] = useMutation(CREATE_USER);
  const [updateUser, { loading: updating }] = useMutation(UPDATE_USER);
  const [updateUserStatus, { loading: updatingStatus }] = useMutation(UPDATE_USER_STATUS);
  const [deleteUser, { loading: deleting }] = useMutation(DELETE_USER);

  const users = data?.users?.users || [];
  const pagination = data?.users?.pagination || { total: 0, page: 1, pageSize: 10, totalPages: 0 };

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchQuery, roleFilter, statusFilter]);

  const handleCreateUser = async () => {
    if (!newUsername || !newPassword) {
      toast({
        title: 'Validation Error',
        description: 'Username and password are required',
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
      await createUser({
        variables: {
          username: newUsername.trim(),
          password: newPassword.trim(),
          name: newName || null,
          role: newRole,
        },
      });

      toast({
        title: 'User Created',
        description: `User ${newUsername} has been created successfully`,
      });

      setCreateDialogOpen(false);
      setNewUsername('');
      setNewPassword('');
      setNewName('');
      setNewRole(Role.FRONT_DESK);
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

  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    if (selectedUser.id === currentUser?.id) {
      toast({
        title: 'Action Not Allowed',
        description: 'You cannot change your own details',
        variant: 'destructive',
      });
      return;
    }

    try {
      await updateUser({
        variables: {
          userId: selectedUser.id,
          username: editUsername !== selectedUser.username ? editUsername.trim() : undefined,
          name: editName !== selectedUser.name ? editName : undefined,
          role: editRole !== selectedUser.role ? editRole : undefined,
        },
      });

      toast({
        title: 'User Updated',
        description: `${selectedUser.username}'s details have been updated`,
      });

      setEditDialogOpen(false);
      setSelectedUser(null);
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

  const handleToggleStatus = async (user: User) => {
    if (user.id === currentUser?.id) {
      toast({
        title: 'Action Not Allowed',
        description: 'You cannot suspend yourself',
        variant: 'destructive',
      });
      return;
    }

    try {
      await updateUserStatus({
        variables: {
          userId: user.id,
          isActive: !user.is_active,
        },
      });

      // TODO: Restrict suspended users from logging in 
      toast({
        title: user.is_active ? 'User Suspended' : 'User Activated',
        description: `${user.username} has been ${user.is_active ? 'suspended' : 'activated'}`,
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

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    if (selectedUser.id === currentUser?.id) {
      toast({
        title: 'Action Not Allowed',
        description: 'You cannot delete yourself',
        variant: 'destructive',
      });
      return;
    }

    try {
      await deleteUser({
        variables: {
          userId: selectedUser.id,
        },
      });

      toast({
        title: 'User Deleted',
        description: `${selectedUser.username} has been deleted`,
      });

      setDeleteDialogOpen(false);
      setSelectedUser(null);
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

  const openEditDialog = (user: User) => {
    setSelectedUser(user);
    setEditUsername(user.username);
    setEditName(user.name || '');
    setEditRole(user.role);
    setEditDialogOpen(true);
  };

  const openDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  return (
      <MainLayout>
          <div className="p-6 lg:p-8 space-y-6 pt-16 lg:pt-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                      <h1 className="text-3xl font-heading font-bold">
                          User Management
                      </h1>
                      <p className="text-muted-foreground mt-1">
                          Manage system users and their roles (Admin Only)
                      </p>
                  </div>
                  <Button onClick={() => setCreateDialogOpen(true)}>
                      <UserPlus className="w-4 h-4 mr-2" />
                      Create User
                  </Button>
              </div>

              {/* Filters */}
              <Card className="shadow-card">
                  <CardContent className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <Input
                                  placeholder="Search by username or name..."
                                  value={searchQuery}
                                  onChange={(e) =>
                                      setSearchQuery(e.target.value)
                                  }
                                  className="pl-10"
                              />
                          </div>
                          <Select
                              value={roleFilter}
                              onValueChange={setRoleFilter}
                          >
                              <SelectTrigger>
                                  <SelectValue placeholder="Filter by role" />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="all">All Roles</SelectItem>
                                  <SelectItem value={Role.ADMIN}>
                                      Admin
                                  </SelectItem>
                                  <SelectItem value={Role.FRONT_DESK}>
                                      Front Desk
                                  </SelectItem>
                              </SelectContent>
                          </Select>
                          <Select
                              value={statusFilter}
                              onValueChange={setStatusFilter}
                          >
                              <SelectTrigger>
                                  <SelectValue placeholder="Filter by status" />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="all">
                                      All Status
                                  </SelectItem>
                                  <SelectItem value="active">Active</SelectItem>
                                  <SelectItem value="suspended">
                                      Suspended
                                  </SelectItem>
                              </SelectContent>
                          </Select>
                      </div>
                  </CardContent>
              </Card>

              {/* Users Table */}
              <Card className="shadow-card">
                  <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                      <UsersIcon className="w-5 h-5" />
                      Users ({pagination.total})
                  </CardTitle>
                  <CardDescription>
                      View and manage all users in the system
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
                                  Error loading users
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
                      ) : users.length === 0 ? (
                          <div className="text-center py-12 text-muted-foreground">
                              No users found
                          </div>
                      ) : (
                          <Table>
                              <TableHeader>
                                  <TableRow>
                                      <TableHead>Username</TableHead>
                                      <TableHead>Name</TableHead>
                                      <TableHead>Role</TableHead>
                                      <TableHead>Status</TableHead>
                                      <TableHead>Created</TableHead>
                                      <TableHead className="text-right">
                                          Actions
                                      </TableHead>
                                  </TableRow>
                              </TableHeader>
                              <TableBody>
                                  {users.map((user) => (
                                      <TableRow key={user.id}>
                                          <TableCell className="font-medium">
                                              {user.username}
                                          </TableCell>
                                          <TableCell>
                                              {user.name || "-"}
                                          </TableCell>
                                          <TableCell>
                                              <Badge
                                                  variant={
                                                      user.role === Role.ADMIN
                                                          ? "default"
                                                          : "secondary"
                                                  }
                                                  className={cn(
                                                      user.role ===
                                                          Role.ADMIN &&
                                                          "bg-sidebar-ring/20 text-sidebar-ring"
                                                  )}
                                              >
                                                  {user.role === Role.ADMIN && (
                                                      <Shield className="w-3 h-3 mr-1" />
                                                  )}
                                                  {user.role === Role.ADMIN
                                                      ? "Admin"
                                                      : "Front Desk"}
                                              </Badge>
                                          </TableCell>
                                          <TableCell>
                                              <Badge
                                                  variant={
                                                      user.is_active
                                                          ? "default"
                                                          : "destructive"
                                                  }
                                                  className={cn(
                                                      user.is_active
                                                          ? "bg-spot-available/20 text-spot-available"
                                                          : "bg-spot-occupied/20 text-spot-occupied"
                                                  )}
                                              >
                                                  {user.is_active
                                                      ? "Active"
                                                      : "Suspended"}
                                              </Badge>
                                          </TableCell>
                                          <TableCell>
                                              {safeFormatDate(
                                                  user.created_at,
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
                                                                  user
                                                              )
                                                          }
                                                          disabled={
                                                              user.id ===
                                                              currentUser?.id
                                                          }
                                                      >
                                                          <Edit className="w-4 h-4 mr-2" />
                                                          Edit Details
                                                      </DropdownMenuItem>
                                                      <DropdownMenuItem
                                                          onClick={() =>
                                                              handleToggleStatus(
                                                                  user
                                                              )
                                                          }
                                                          disabled={
                                                              user.id ===
                                                                  currentUser?.id ||
                                                              updatingStatus
                                                          }
                                                      >
                                                          <Ban className="w-4 h-4 mr-2" />
                                                          {user.is_active
                                                              ? "Suspend"
                                                              : "Activate"}
                                                      </DropdownMenuItem>
                                                      <DropdownMenuSeparator />
                                                      <DropdownMenuItem
                                                          onClick={() =>
                                                              openDeleteDialog(
                                                                  user
                                                              )
                                                          }
                                                          disabled={
                                                              user.id ===
                                                              currentUser?.id
                                                          }
                                                          className="text-destructive"
                                                      >
                                                          <Trash2 className="w-4 h-4 mr-2" />
                                                          Delete User
                                                      </DropdownMenuItem>
                                                  </DropdownMenuContent>
                                              </DropdownMenu>
                                          </TableCell>
                                      </TableRow>
                                  ))}
                              </TableBody>
                          </Table>
                      )}
                      {users.length > 0 && (
                          <TablePagination
                              currentPage={pagination.page}
                              totalPages={pagination.totalPages}
                              pageSize={pagination.pageSize}
                              total={pagination.total}
                              onPageChange={setPage}
                              onPageSizeChange={(newSize) => {
                                  setPageSize(newSize);
                                  setPage(1);
                              }}
                          />
                      )}
                  </CardContent>
              </Card>

              {/* Create User Dialog */}
              <Dialog
                  open={createDialogOpen}
                  onOpenChange={setCreateDialogOpen}
              >
                  <DialogContent>
                      <DialogHeader>
                          <DialogTitle>Create New User</DialogTitle>
                          <DialogDescription>
                              Add a new user to the system. They will be able to
                              login immediately.
                          </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                          <div className="space-y-2">
                              <Label htmlFor="username">Username *</Label>
                              <Input
                                  id="username"
                                  value={newUsername}
                                  onChange={(e) =>
                                      setNewUsername(e.target.value)
                                  }
                                  placeholder="johndoe"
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
                          <div className="space-y-2">
                              <Label htmlFor="role">Role *</Label>
                              <Select
                                  value={newRole}
                                  onValueChange={(value) =>
                                      setNewRole(value as Role)
                                  }
                              >
                                  <SelectTrigger>
                                      <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                      <SelectItem value={Role.FRONT_DESK}>
                                          Front Desk
                                      </SelectItem>
                                      <SelectItem value={Role.ADMIN}>
                                          Admin
                                      </SelectItem>
                                  </SelectContent>
                              </Select>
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
                              onClick={handleCreateUser}
                              disabled={creating}
                          >
                              {creating && (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              )}
                              Create User
                          </Button>
                      </DialogFooter>
                  </DialogContent>
              </Dialog>

              {/* Edit User Dialog */}
              <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                  <DialogContent>
                      <DialogHeader>
                          <DialogTitle>Edit User Details</DialogTitle>
                          <DialogDescription>
                              Update details for {selectedUser?.username}
                          </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                          <div className="space-y-2">
                              <Label htmlFor="edit-username">Username</Label>
                              <Input
                                  id="edit-username"
                                  value={editUsername}
                                  onChange={(e) =>
                                      setEditUsername(e.target.value)
                                  }
                              />
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="edit-name">Name</Label>
                              <Input
                                  id="edit-name"
                                  value={editName}
                                  onChange={(e) =>
                                      setEditName(e.target.value)
                                  }
                                  placeholder="John Doe"
                              />
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="edit-role">Role</Label>
                              <Select
                                  value={editRole}
                                  onValueChange={(value) =>
                                      setEditRole(value as Role)
                                  }
                              >
                                  <SelectTrigger>
                                      <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                      <SelectItem value={Role.FRONT_DESK}>
                                          Front Desk
                                      </SelectItem>
                                      <SelectItem value={Role.ADMIN}>
                                          Admin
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
                              onClick={handleUpdateUser}
                              disabled={updating}
                          >
                              {updating && (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              )}
                              Save Changes
                          </Button>
                      </DialogFooter>
                  </DialogContent>
              </Dialog>

              {/* Delete User Dialog */}
              <Dialog
                  open={deleteDialogOpen}
                  onOpenChange={setDeleteDialogOpen}
              >
                  <DialogContent>
                      <DialogHeader>
                          <DialogTitle>Delete User</DialogTitle>
                          <DialogDescription>
                              Are you sure you want to delete{" "}
                              {selectedUser?.username}? This action cannot be
                              undone.
                          </DialogDescription>
                      </DialogHeader>
                      <div className="py-4">
                          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                              <p className="text-sm text-destructive font-medium">
                                  ⚠️ Warning: This will permanently delete the
                                  user and all associated data.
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
                              onClick={handleDeleteUser}
                              disabled={deleting}
                          >
                              {deleting && (
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              )}
                              Delete User
                          </Button>
                      </DialogFooter>
                  </DialogContent>
              </Dialog>
          </div>
      </MainLayout>
  );
};

export default Users;
