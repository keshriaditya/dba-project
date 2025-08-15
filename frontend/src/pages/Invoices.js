import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { PlusIcon, SearchIcon, DollarSignIcon } from 'lucide-react';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Invoices = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    status: ''
  });
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { isAdminOrPM } = useAuth();

  const queryClient = useQueryClient();

  // Mutation for creating invoice
  const createInvoiceMutation = useMutation(
    async (invoiceData) => {
      const response = await api.post('/invoices', invoiceData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['invoices']);
        setShowAddModal(false);
        alert('Invoice created successfully!');
      },
      onError: (error) => {
        alert('Error creating invoice: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  // Mutation for updating invoice
  const updateInvoiceMutation = useMutation(
    async ({ id, invoiceData }) => {
      const response = await api.put(`/invoices/${id}`, invoiceData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['invoices']);
        setShowEditModal(false);
        setSelectedInvoice(null);
        alert('Invoice updated successfully!');
      },
      onError: (error) => {
        alert('Error updating invoice: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  const { data, isLoading, error } = useQuery(
    ['invoices', { page, search, ...filters }],
    async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...filters
      };
      const response = await api.get('/invoices', params);
      return response.data;
    }
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'Draft': return 'badge-gray';
      case 'Sent': return 'badge-primary';
      case 'Paid': return 'badge-success';
      case 'Overdue': return 'badge-danger';
      case 'Cancelled': return 'badge-gray';
      case 'Partially Paid': return 'badge-warning';
      default: return 'badge-gray';
    }
  };

  if (!isAdminOrPM()) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
        <p className="text-gray-600">You don't have permission to view invoices.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load invoices</h3>
        <p className="text-gray-600">Please try refreshing the page.</p>
      </div>
    );
  }

  const invoices = data?.invoices || [];
  const pagination = data?.pagination || {};

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setShowInvoiceModal(true);
  };

  const handleEditInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setShowEditModal(true);
  };

  const handleAddInvoice = () => {
    setShowAddModal(true);
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    
    // Only trigger search if input has 3+ characters or is empty
    if (value.length >= 3 || value.length === 0) {
      setSearch(value);
      setPage(1);
    }
  };

  const handleCloseModal = () => {
    setSelectedInvoice(null);
    setShowInvoiceModal(false);
    setShowEditModal(false);
    setShowAddModal(false);
  };

  const handleAddInvoiceSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const invoiceData = {
      invoiceNumber: formElements.invoiceNumber.value,
      amount: parseFloat(formElements.amount.value),
      clientId: formElements.clientId.value,
      projectId: formElements.projectId.value || null,
      dueDate: formElements.dueDate.value,
      status: formElements.status.value,
      description: formElements.description.value || null
    };

    // Basic validation
    if (!invoiceData.invoiceNumber || !invoiceData.amount || !invoiceData.clientId || !invoiceData.dueDate) {
      alert('Please fill in all required fields');
      return;
    }

    createInvoiceMutation.mutate(invoiceData);
  };

  const handleEditInvoiceSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const invoiceData = {
      invoiceNumber: formElements.invoiceNumber.value,
      amount: parseFloat(formElements.amount.value),
      clientId: formElements.clientId.value,
      projectId: formElements.projectId.value || null,
      dueDate: formElements.dueDate.value,
      status: formElements.status.value,
      description: formElements.description.value || null
    };

    // Basic validation
    if (!invoiceData.invoiceNumber || !invoiceData.amount || !invoiceData.clientId || !invoiceData.dueDate) {
      alert('Please fill in all required fields');
      return;
    }

    updateInvoiceMutation.mutate({ id: selectedInvoice._id, invoiceData });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage client invoices and track payments.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <button onClick={handleAddInvoice} className="btn-primary">
            <PlusIcon className="h-5 w-5 mr-2" />
            New Invoice
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search invoices... (min 3 characters)"
                value={searchInput}
                onChange={handleSearch}
                className="input pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="input w-40"
            >
              <option value="">All Status</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="card">
        <div className="overflow-hidden">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">Invoice #</th>
                <th className="table-header-cell">Client</th>
                <th className="table-header-cell">Project</th>
                <th className="table-header-cell">Amount</th>
                <th className="table-header-cell">Due Date</th>
                <th className="table-header-cell">Status</th>
                <th className="table-header-cell">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="table-body">
              {invoices.map((invoice) => (
                <tr key={invoice._id}>
                  <td className="table-cell">
                    <div className="text-sm font-medium text-gray-900">
                      {invoice.invoiceNumber}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(invoice.issueDate).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {invoice.clientId?.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {invoice.clientId?.email}
                      </div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm text-gray-900">
                      {invoice.projectId?.name}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        ${invoice.totalAmount?.toLocaleString()}
                      </div>
                      {invoice.amountPaid > 0 && (
                        <div className="text-sm text-green-600">
                          ${invoice.amountPaid?.toLocaleString()} paid
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm text-gray-900">
                      {new Date(invoice.dueDate).toLocaleDateString()}
                    </div>
                    {new Date(invoice.dueDate) < new Date() && 
                     !['Paid', 'Cancelled'].includes(invoice.status) && (
                      <div className="text-sm text-red-600">
                        {Math.ceil((new Date() - new Date(invoice.dueDate)) / (1000 * 60 * 60 * 24))} days overdue
                      </div>
                    )}
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${getStatusColor(invoice.status)}`}>
                      {invoice.status}
                    </span>
                  </td>
                  <td className="table-cell text-right text-sm font-medium">
                    <div className="flex items-center gap-2 justify-end">
                      <button 
                        onClick={() => handleViewInvoice(invoice)}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        View
                      </button>
                      <button 
                        onClick={() => handleEditInvoice(invoice)}
                        className="text-gray-600 hover:text-gray-900"
                      >
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {invoices.length === 0 && (
          <div className="text-center py-12">
            <DollarSignIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
            <p className="text-gray-600 mb-4">
              {search || filters.status
                ? 'Try adjusting your search or filters.'
                : 'Create your first invoice to get started.'}
            </p>
            <button className="btn-primary">
              <PlusIcon className="h-5 w-5 mr-2" />
              Create Invoice
            </button>
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="btn-secondary disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === pagination.pages}
                className="btn-secondary disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing{' '}
                  <span className="font-medium">
                    {(page - 1) * pagination.limit + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-medium">
                    {Math.min(page * pagination.limit, pagination.total)}
                  </span>{' '}
                  of <span className="font-medium">{pagination.total}</span> results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  {[...Array(pagination.pages)].map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setPage(i + 1)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        page === i + 1
                          ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* View Invoice Modal */}
      {showInvoiceModal && selectedInvoice && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Invoice Details</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xl font-medium text-gray-900">Invoice #{selectedInvoice.invoiceNumber}</h4>
                      <p className="text-sm text-gray-600">{new Date(selectedInvoice.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-gray-900">${selectedInvoice.amount?.toLocaleString()}</div>
                      <span className={`badge ${selectedInvoice.status === 'Paid' ? 'badge-success' : selectedInvoice.status === 'Sent' ? 'badge-primary' : 'badge-danger'}`}>
                        {selectedInvoice.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Client</label>
                    <p className="text-sm text-gray-900">{selectedInvoice.clientId?.name || 'N/A'}</p>
                    <p className="text-xs text-gray-500">{selectedInvoice.clientId?.email || ''}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Project</label>
                    <p className="text-sm text-gray-900">{selectedInvoice.projectId?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Due Date</label>
                    <p className="text-sm text-gray-900">
                      {selectedInvoice.dueDate ? new Date(selectedInvoice.dueDate).toLocaleDateString() : 'No due date'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Days Overdue</label>
                    <p className="text-sm text-gray-900">
                      {selectedInvoice.dueDate && new Date(selectedInvoice.dueDate) < new Date() && selectedInvoice.status !== 'Paid' 
                        ? Math.floor((new Date() - new Date(selectedInvoice.dueDate)) / (1000 * 60 * 60 * 24)) + ' days'
                        : 'Not overdue'
                      }
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Description</label>
                  <p className="text-sm text-gray-900">{selectedInvoice.description || 'No description provided'}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Amount Paid</label>
                  <p className="text-sm text-gray-900">
                    {selectedInvoice.status === 'Paid' ? `$${selectedInvoice.amount?.toLocaleString()}` : '$0'}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button 
                  onClick={() => handleEditInvoice(selectedInvoice)}
                  className="btn-primary"
                >
                  Edit Invoice
                </button>
                <button
                  onClick={handleCloseModal}
                  className="btn-secondary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Invoice Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Create New Invoice</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleAddInvoiceSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Invoice Number *</label>
                    <input
                      name="invoiceNumber"
                      type="text"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="INV-2024-0001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Amount *</label>
                    <input
                      name="amount"
                      type="number"
                      required
                      step="0.01"
                      min="0"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Client *</label>
                    <select 
                      name="clientId"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select client</option>
                      <option value="healthplus">HealthPlus Medical</option>
                      <option value="edutech">EduTech Learning</option>
                      <option value="techcorp">TechCorp Solutions</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Project</label>
                    <select 
                      name="projectId"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select project</option>
                      <option value="healthplus-portal">HealthPlus Patient Portal</option>
                      <option value="edutech-app">EduTech Mobile App</option>
                      <option value="techcorp-redesign">TechCorp Website Redesign</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Due Date *</label>
                    <input
                      name="dueDate"
                      type="date"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Paid">Paid</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter invoice description..."
                  />
                </div>
              </form>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn-secondary"
                  disabled={createInvoiceMutation.isLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-primary"
                  disabled={createInvoiceMutation.isLoading}
                >
                  {createInvoiceMutation.isLoading ? 'Creating...' : 'Create Invoice'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Invoice Modal */}
      {showEditModal && selectedInvoice && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit Invoice</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleEditInvoiceSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Invoice Number *</label>
                    <input
                      name="invoiceNumber"
                      type="text"
                      required
                      defaultValue={selectedInvoice.invoiceNumber}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="INV-2024-0001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Amount *</label>
                    <input
                      name="amount"
                      type="number"
                      required
                      step="0.01"
                      min="0"
                      defaultValue={selectedInvoice.amount || selectedInvoice.totalAmount}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Client *</label>
                    <select 
                      name="clientId"
                      required
                      defaultValue={selectedInvoice.clientId?._id || selectedInvoice.clientId?.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select client</option>
                      <option value="healthplus">HealthPlus Medical</option>
                      <option value="edutech">EduTech Learning</option>
                      <option value="techcorp">TechCorp Solutions</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Project</label>
                    <select 
                      name="projectId"
                      defaultValue={selectedInvoice.projectId?._id || selectedInvoice.projectId?.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select project</option>
                      <option value="healthplus-portal">HealthPlus Patient Portal</option>
                      <option value="edutech-app">EduTech Mobile App</option>
                      <option value="techcorp-redesign">TechCorp Website Redesign</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Due Date *</label>
                    <input
                      name="dueDate"
                      type="date"
                      required
                      defaultValue={selectedInvoice.dueDate ? new Date(selectedInvoice.dueDate).toISOString().split('T')[0] : ''}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status"
                      defaultValue={selectedInvoice.status}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Paid">Paid</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={selectedInvoice.description}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter invoice description..."
                  />
                </div>
              </form>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn-secondary"
                  disabled={updateInvoiceMutation.isLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-primary"
                  disabled={updateInvoiceMutation.isLoading}
                >
                  {updateInvoiceMutation.isLoading ? 'Updating...' : 'Update Invoice'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
