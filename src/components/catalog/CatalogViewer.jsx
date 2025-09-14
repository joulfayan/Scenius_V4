
import React, { useState, useEffect, useCallback } from 'react';
import { CatalogItem } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Loader2, Diamond, Plus, Package, Shirt, Car, Sparkle, Search, X, Trash2 } from 'lucide-react'; // Added Trash2
import { toast } from "sonner";

// Using a subset of breakdown categories for the catalog for now
const catalogCategories = {
  props: { label: 'Props', icon: Package },
  costumes: { label: 'Costumes', icon: Shirt },
  vehicles: { label: 'Vehicles', icon: Car },
  makeup: { label: 'Makeup', icon: Sparkle },
  set_dressing: { label: 'Set Dressing', icon: Package },
  special_equipment: { label: 'Special Equipment', icon: Package },
  miscellaneous: { label: 'Miscellaneous', icon: Diamond },
};

const statusColors = {
  needed: 'bg-yellow-100 text-yellow-800',
  sourced: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  returned: 'bg-gray-100 text-gray-800',
};

export default function CatalogViewer({ projectId }) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set()); // New state for selected items
  const [isDeleting, setIsDeleting] = useState(false); // New state for bulk delete loading

  const loadItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedItems = await CatalogItem.filter({ project_id: projectId }, '-created_date');
      setItems(fetchedItems);
    } catch (error) {
      console.error('Error loading catalog items:', error);
      toast.error('Failed to load catalog.');
    }
    setIsLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleCreateItem = async (itemData) => {
    setIsCreating(true);
    try {
      const newItem = await CatalogItem.create({
        ...itemData,
        project_id: projectId
      });
      
      setItems(prev => [newItem, ...prev]);
      setShowAddDialog(false);
      toast.success(`"${itemData.name}" added to catalog successfully.`);
    } catch (error) {
      console.error('Error creating catalog item:', error);
      toast.error('Failed to add item to catalog.');
    }
    setIsCreating(false);
  };

  const handleEditItem = (item) => {
    setEditingItem(item);
    setShowEditDialog(true);
  };

  const handleUpdateItem = async (itemData) => {
    setIsUpdating(true);
    try {
      const updatedItem = await CatalogItem.update(editingItem.id, itemData);
      
      setItems(prev => prev.map(item => 
        item.id === editingItem.id ? { ...item, ...itemData } : item
      ));
      setShowEditDialog(false);
      setEditingItem(null);
      toast.success(`"${itemData.name}" updated successfully.`);
    } catch (error) {
      console.error('Error updating catalog item:', error);
      toast.error('Failed to update item.');
    }
    setIsUpdating(false);
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedItems(new Set(filteredItems.map(item => item.id)));
    } else {
      setSelectedItems(new Set());
    }
  };

  const handleSelectItem = (itemId, checked) => {
    const newSelected = new Set(selectedItems);
    if (checked) {
      newSelected.add(itemId);
    } else {
      newSelected.delete(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleBulkDelete = async () => {
    const itemsToDelete = filteredItems.filter(item => selectedItems.has(item.id));
    const itemNames = itemsToDelete.map(item => item.name).join(', ');
    
    if (window.confirm(`Are you sure you want to delete ${selectedItems.size} item(s)?\n\n${itemNames}`)) {
      setIsDeleting(true);
      try {
        // Delete all selected items
        await Promise.all(
          Array.from(selectedItems).map(itemId => CatalogItem.delete(itemId))
        );
        
        // Update local state
        setItems(prev => prev.filter(item => !selectedItems.has(item.id)));
        setSelectedItems(new Set());
        
        toast.success(`${selectedItems.size} item(s) deleted successfully.`);
      } catch (error) {
        console.error('Error deleting items:', error);
        toast.error('Failed to delete some items.');
      }
      setIsDeleting(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.name}"?`)) {
      try {
        await CatalogItem.delete(item.id);
        setItems(prev => prev.filter(i => i.id !== item.id));
        // Also remove from selectedItems if it was selected
        setSelectedItems(prev => {
          const newSet = new Set(prev);
          newSet.delete(item.id);
          return newSet;
        });
        toast.success(`"${item.name}" deleted successfully.`);
      } catch (error) {
        console.error('Error deleting catalog item:', error);
        toast.error('Failed to delete item.');
      }
    }
  };

  const ItemForm = ({ item, onSubmit, onCancel, isSubmitting, title }) => {
    const [formData, setFormData] = useState({
      name: item?.name || '',
      description: item?.description || '',
      category: item?.category || 'props',
      source: item?.source || 'rent',
      status: item?.status || 'needed',
      quantity_needed: item?.quantity_needed || 1,
      cost: item?.cost ? String(item.cost) : '',
      vendor: item?.vendor || '',
      notes: item?.notes || ''
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      if (!formData.name.trim()) {
        toast.error('Item name is required.');
        return;
      }
      
      const itemData = {
        ...formData,
        cost: formData.cost ? parseFloat(formData.cost) : undefined
      };
      
      onSubmit(itemData);
    };

    return (
      <Dialog open onOpenChange={(open) => !open && onCancel()}>
        <DialogContent className="sm:max-w-md bg-[var(--surface-1)] border-[var(--line)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--fg)]">{title}</DialogTitle>
            <DialogDescription className="text-[var(--fg-muted)]">
              {item ? 'Update the catalog item details.' : 'Add a new item to your project catalog.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-[var(--fg)]">Item Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Coffee cup, Leather jacket, etc."
                required
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>
            
            <div>
              <Label htmlFor="description" className="text-[var(--fg)]">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Detailed description of the item..."
                rows={2}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="category" className="text-[var(--fg)]">Category</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => setFormData({...formData, category: value})}
                >
                  <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(catalogCategories).map(([key, { label }]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="source" className="text-[var(--fg)]">Source</Label>
                <Select 
                  value={formData.source} 
                  onValueChange={(value) => setFormData({...formData, source: value})}
                >
                  <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="purchase">Purchase</SelectItem>
                    <SelectItem value="rent">Rent</SelectItem>
                    <SelectItem value="build">Build</SelectItem>
                    <SelectItem value="owned">Already Owned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="status" className="text-[var(--fg)]">Status</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData({...formData, status: value})}
                >
                  <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="needed">Needed</SelectItem>
                    <SelectItem value="sourced">Sourced</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="returned">Returned</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="quantity" className="text-[var(--fg)]">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity_needed}
                  onChange={(e) => setFormData({...formData, quantity_needed: parseInt(e.target.value) || 1})}
                  className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cost" className="text-[var(--fg)]">Estimated Cost</Label>
                <Input
                  id="cost"
                  type="number"
                  step="0.01"
                  value={formData.cost}
                  onChange={(e) => setFormData({...formData, cost: e.target.value})}
                  placeholder="0.00"
                  className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                />
              </div>

              <div>
                <Label htmlFor="vendor" className="text-[var(--fg)]">Vendor/Supplier</Label>
                <Input
                  id="vendor"
                  value={formData.vendor}
                  onChange={(e) => setFormData({...formData, vendor: e.target.value})}
                  placeholder="Company name"
                  className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes" className="text-[var(--fg)]">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Additional notes, requirements, etc."
                rows={2}
                className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel}
                className="flex-1 bg-[var(--surface-1)] border-[var(--line)] hover:bg-[var(--surface-2)]"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting || !formData.name.trim()}
                className="flex-1 bg-[var(--accent)] text-white hover:opacity-90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {item ? 'Updating...' : 'Adding...'}
                  </>
                ) : (
                  item ? 'Update Item' : 'Add Item'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    );
  };

  const filteredItems = items.filter(item => {
    const searchMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const categoryMatch = categoryFilter === 'all' || item.category === categoryFilter;
    return searchMatch && categoryMatch;
  });

  const selectedCount = selectedItems.size;
  const allSelected = filteredItems.length > 0 && selectedCount === filteredItems.length;
  const someSelected = selectedCount > 0 && selectedCount < filteredItems.length;

  if (isLoading) {
    return <div className="flex justify-center items-center h-96"><Loader2 className="w-8 h-8 animate-spin text-[var(--fg-muted)]" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--fg)] flex items-center gap-2">
            <Diamond className="w-6 h-6 text-blue-500" /> Catalog
          </h2>
          <p className="text-[var(--fg-muted)]">A central repository for all production assets.</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedCount > 0 && (
            <Button
              onClick={handleBulkDelete}
              disabled={isDeleting}
              variant="destructive"
              className="bg-red-500 text-white hover:bg-red-600"
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Delete {selectedCount} Item{selectedCount > 1 ? 's' : ''}
            </Button>
          )}
          <Button onClick={() => setShowAddDialog(true)} className="bg-[var(--accent)] text-white hover:opacity-90">
            <Plus className="w-4 h-4 mr-2" />
            Add Item Manually
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--fg-muted)]" />
          <Input 
            placeholder="Search assets..."
            className="pl-9 bg-[var(--surface-1)] border-[var(--line)]"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-48 bg-[var(--surface-1)] border-[var(--line)]">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {Object.entries(catalogCategories).map(([key, { label }]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Catalog Table */}
      <div className="rounded-lg border border-[var(--line)] overflow-hidden bg-[var(--surface-1)]">
        <Table>
          <TableHeader className="bg-[var(--surface-2)]">
            <TableRow>
              <TableHead className="w-12 text-[var(--fg-muted)]">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={input => {
                    if (input) input.indeterminate = someSelected;
                  }}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded border-[var(--line)]"
                />
              </TableHead>
              <TableHead className="w-2/5 text-[var(--fg-muted)]">Name</TableHead>
              <TableHead className="text-[var(--fg-muted)]">Category</TableHead>
              <TableHead className="text-[var(--fg-muted)]">Source</TableHead>
              <TableHead className="text-[var(--fg-muted)]">Status</TableHead>
              <TableHead className="text-[var(--fg-muted)]">Qty</TableHead>
              <TableHead className="text-right text-[var(--fg-muted)]">Cost</TableHead>
              <TableHead className="text-right text-[var(--fg-muted)]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map(item => (
              <TableRow key={item.id} className="border-[var(--line)]">
                <TableCell>
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item.id)}
                    onChange={(e) => handleSelectItem(item.id, e.target.checked)}
                    className="rounded border-[var(--line)]"
                  />
                </TableCell>
                <TableCell className="font-medium text-[var(--fg)]">
                  <div>
                    <p>{item.name}</p>
                    {item.description && (
                      <p className="text-sm text-[var(--fg-muted)] mt-1">{item.description}</p>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-[var(--fg)]">
                  <div className="flex items-center gap-2">
                    {React.createElement(catalogCategories[item.category]?.icon || Diamond, {className: "w-4 h-4 text-[var(--fg-muted)]"})}
                    {catalogCategories[item.category]?.label || 'Uncategorized'}
                  </div>
                </TableCell>
                <TableCell className="capitalize text-[var(--fg)]">{item.source}</TableCell>
                <TableCell>
                  <Badge className={`capitalize ${statusColors[item.status]}`}>{item.status}</Badge>
                </TableCell>
                <TableCell className="text-[var(--fg)]">{item.quantity_needed || 1}</TableCell>
                <TableCell className="text-right text-[var(--fg)]">
                  {item.cost ? `$${item.cost.toFixed(2)}` : '-'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center gap-1 justify-end">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleEditItem(item)}
                      className="text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      Edit
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleDeleteItem(item)}
                      className="text-red-500 hover:text-red-600"
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredItems.length === 0 && (
          <div className="text-center p-8 text-[var(--fg-muted)]">
            {searchTerm || categoryFilter !== 'all' 
              ? 'No items match your filters.' 
              : 'No catalog items yet. Add your first item manually or tag elements in the breakdown.'
            }
          </div>
        )}
      </div>

      {/* Add Item Dialog */}
      {showAddDialog && (
        <ItemForm
          onSubmit={handleCreateItem}
          onCancel={() => setShowAddDialog(false)}
          isSubmitting={isCreating}
          title="Add New Catalog Item"
        />
      )}

      {/* Edit Item Dialog */}
      {showEditDialog && editingItem && (
        <ItemForm
          item={editingItem}
          onSubmit={handleUpdateItem}
          onCancel={() => {
            setShowEditDialog(false);
            setEditingItem(null);
          }}
          isSubmitting={isUpdating}
          title="Edit Catalog Item"
        />
      )}
    </div>
  );
}
