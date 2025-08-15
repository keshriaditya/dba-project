import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { PlusIcon, SearchIcon, FilterIcon } from 'lucide-react';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Clients = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    industry: '',
    status: ''
  });
  const [selectedClient, setSelectedClient] = useState(null);
  const [showClientModal, setShowClientModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { isAdminOrPM } = useAuth();
  
  const queryClient = useQueryClient();

  // Mutation for creating client
  const createClientMutation = useMutation(
    async (clientData) => {
      const response = await api.post('/clients', clientData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['clients']);
        setShowAddModal(false);
        alert('Client created successfully!');
      },
      onError: (error) => {
        alert('Error creating client: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  // Mutation for updating client
  const updateClientMutation = useMutation(
    async ({ id, clientData }) => {
      const response = await api.put(`/clients/${id}`, clientData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['clients']);
        setShowEditModal(false);
        setSelectedClient(null);
        alert('Client updated successfully!');
      },
      onError: (error) => {
        alert('Error updating client: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  const { data, isLoading, error } = useQuery(
    ['clients', { page, search, ...filters }],
    async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...filters
      };
      const response = await api.get('/clients', params);
      return response.data;
    }
  );

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    
    // Only trigger search if input has 3+ characters or is empty
    if (value.length >= 3 || value.length === 0) {
      setSearch(value);
      setPage(1);
    }
  };

  const handleViewClient = (client) => {
    setSelectedClient(client);
    setShowClientModal(true);
  };

  const handleCloseModal = () => {
    setSelectedClient(null);
    setShowClientModal(false);
    setShowEditModal(false);
  };

  const handleAddClient = () => {
    setShowAddModal(true);
  };

  const handleEditClient = (client) => {
    setSelectedClient(client);
    setShowEditModal(true);
    setShowClientModal(false);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
  };

  const handleAddClientSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const clientData = {
      name: formElements.name.value,
      email: formElements.email.value,
      industry: formElements.industry.value || null,
      status: formElements.status.value,
      contactPerson: {
        name: formElements.contactPerson.value || null,
        phone: formElements.phone.value || null
      },
      description: formElements.description.value || null
    };

    // Basic validation
    if (!clientData.name || !clientData.email) {
      alert('Please fill in all required fields');
      return;
    }

    // Phone validation - must be exactly 10 digits
    if (clientData.contactPerson.phone && !/^\d{10}$/.test(clientData.contactPerson.phone)) {
      alert('Please provide a valid phone number (10 digits only)');
      return;
    }

    createClientMutation.mutate(clientData);
  };

  const handleEditClientSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const clientData = {
      name: formElements.name.value,
      email: formElements.email.value,
      industry: formElements.industry.value || null,
      status: formElements.status.value,
      contactPerson: {
        name: formElements.contactPerson.value || null,
        phone: formElements.phone.value || null
      },
      description: formElements.description.value || null
    };

    // Basic validation
    if (!clientData.name || !clientData.email) {
      alert('Please fill in all required fields');
      return;
    }

    // Phone validation - must be exactly 10 digits
    if (clientData.contactPerson.phone && !/^\d{10}$/.test(clientData.contactPerson.phone)) {
      alert('Please provide a valid phone number (10 digits only)');
      return;
    }

    updateClientMutation.mutate({ id: selectedClient._id, clientData });
  };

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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load clients</h3>
        <p className="text-gray-600">Please try refreshing the page.</p>
      </div>
    );
  }

  const clients = data?.clients || [];
  const pagination = data?.pagination || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage your client relationships and project history.
          </p>
        </div>
        {isAdminOrPM() && (
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            <button onClick={handleAddClient} className="btn-primary">
              <PlusIcon className="h-5 w-5 mr-2" />
              Add Client
            </button>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search clients... (min 3 characters)"
                value={searchInput}
                onChange={handleSearch}
                className="input pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <select
              value={filters.industry}
              onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
              className="input w-40"
            >
              <option value="">All Industries</option>
              <option value="Technology">Technology</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Finance">Finance</option>
              <option value="E-commerce">E-commerce</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="input w-32"
            >
              <option value="">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Prospect">Prospect</option>
            </select>
          </div>
        </div>
      </div>

      {/* Clients Table */}
      <div className="card">
        <div className="overflow-hidden">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">Company</th>
                <th className="table-header-cell">Industry</th>
                <th className="table-header-cell">Contact</th>
                <th className="table-header-cell">Projects</th>
                <th className="table-header-cell">Status</th>
                <th className="table-header-cell">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="table-body">
              {clients.map((client) => (
                <tr key={client._id}>
                  <td className="table-cell">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {client.name}
                      </div>
                      <div className="text-sm text-gray-500">{client.email}</div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className="badge-gray">{client.industry}</span>
                  </td>
                  <td className="table-cell">
                    <div>
                      <div className="text-sm text-gray-900">
                        {client.contactPerson?.name}
                      </div>
                      <div className="text-sm text-gray-500">{client.phone}</div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm text-gray-900">
                      {client.activeProjects || 0} active
                    </div>
                    <div className="text-sm text-gray-500">
                      {client.totalProjects || 0} total
                    </div>
                  </td>
                  <td className="table-cell">
                    <span
                      className={`badge ${
                        client.status === 'Active'
                          ? 'badge-success'
                          : client.status === 'Prospect'
                          ? 'badge-warning'
                          : 'badge-gray'
                      }`}
                    >
                      {client.status}
                    </span>
                  </td>
                  <td className="table-cell text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button 
                        onClick={() => handleViewClient(client)}
                        className="text-primary-600 hover:text-primary-900 px-2 py-1"
                      >
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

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

      {/* Client Details Modal */}
      {showClientModal && selectedClient && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Client Details</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-xl font-medium text-gray-900 mb-2">{selectedClient.name}</h4>
                  <p className="text-sm text-gray-500">{selectedClient.email}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Industry</label>
                    <p className="text-sm text-gray-900">{selectedClient.industry}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <p className="text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        selectedClient.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedClient.status}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Contact Person</label>
                    <p className="text-sm text-gray-900">{selectedClient.contactPerson?.name || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Phone</label>
                    <p className="text-sm text-gray-900">{selectedClient.contactPerson?.phone || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Total Projects</label>
                    <p className="text-sm text-gray-900">{selectedClient.totalProjects || 0}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Active Projects</label>
                    <p className="text-sm text-gray-900">{selectedClient.activeProjects || 0}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Description</label>
                  <p className="text-sm text-gray-900">{selectedClient.description || 'No description available'}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Member Since</label>
                  <p className="text-sm text-gray-900">
                    {new Date(selectedClient.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                {isAdminOrPM() && (
                  <button 
                    onClick={() => handleEditClient(selectedClient)}
                    className="btn-primary"
                  >
                    Edit Client
                  </button>
                )}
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

      {/* Add Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Add New Client</h3>
                <button
                  onClick={handleCloseAddModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleAddClientSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Company Name *</label>
                    <input
                      name="name"
                      type="text"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter company name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email *</label>
                    <input
                      name="email"
                      type="email"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter email address"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Industry</label>
                    <select name="industry" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500">
                      <option value="">Select industry</option>
                      <option value="Technology">Technology</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Education">Education</option>
                      <option value="Finance">Finance</option>
                      <option value="Retail">Retail</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select name="status" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Contact Person</label>
                    <input
                      name="contactPerson"
                      type="text"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter contact person name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone (10 digits only)</label>
                    <input
                      name="phone"
                      type="tel"
                      pattern="[0-9]{10}"
                      maxLength="10"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter phone number"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter client description"
                  />
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={handleCloseAddModal}
                    className="btn-secondary"
                    disabled={createClientMutation.isLoading}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="btn-primary"
                    disabled={createClientMutation.isLoading}
                  >
                    {createClientMutation.isLoading ? 'Creating...' : 'Add Client'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {showEditModal && selectedClient && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit Client</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleEditClientSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Company Name *</label>
                    <input
                      name="name"
                      type="text"
                      required
                      defaultValue={selectedClient.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter company name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email *</label>
                    <input
                      name="email"
                      type="email"
                      required
                      defaultValue={selectedClient.email}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter email address"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Industry</label>
                    <select 
                      name="industry" 
                      defaultValue={selectedClient.industry}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select industry</option>
                      <option value="Technology">Technology</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Education">Education</option>
                      <option value="Finance">Finance</option>
                      <option value="Retail">Retail</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status" 
                      defaultValue={selectedClient.status}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Contact Person</label>
                    <input
                      name="contactPerson"
                      type="text"
                      defaultValue={selectedClient.contactPerson?.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter contact person name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone (10 digits only)</label>
                    <input
                      name="phone"
                      type="tel"
                      pattern="[0-9]{10}"
                      maxLength="10"
                      defaultValue={selectedClient.contactPerson?.phone}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter phone number"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={selectedClient.description}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter client description"
                  />
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="btn-secondary"
                    disabled={updateClientMutation.isLoading}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="btn-primary"
                    disabled={updateClientMutation.isLoading}
                  >
                    {updateClientMutation.isLoading ? 'Updating...' : 'Update Client'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;
