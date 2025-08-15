import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { PlusIcon, SearchIcon } from 'lucide-react';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Projects = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    priority: ''
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const { isAdminOrPM } = useAuth();

  const queryClient = useQueryClient();

  // Mutation for creating project
  const createProjectMutation = useMutation(
    async (projectData) => {
      const response = await api.post('/projects', projectData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['projects']);
        setShowAddModal(false);
        alert('Project created successfully!');
      },
      onError: (error) => {
        alert('Error creating project: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  // Mutation for updating project
  const updateProjectMutation = useMutation(
    async ({ id, projectData }) => {
      const response = await api.put(`/projects/${id}`, projectData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['projects']);
        setShowEditModal(false);
        setSelectedProject(null);
        alert('Project updated successfully!');
      },
      onError: (error) => {
        alert('Error updating project: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  const { data, isLoading, error } = useQuery(
    ['projects', { page, search, ...filters }],
    async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...filters
      };
      const response = await api.get('/projects', params);
      return response.data;
    }
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'Planning': return 'badge-warning';
      case 'In Progress': return 'badge-primary';
      case 'Completed': return 'badge-success';
      case 'On Hold': return 'badge-gray';
      case 'Cancelled': return 'badge-danger';
      default: return 'badge-gray';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Critical': return 'badge-danger';
      case 'High': return 'badge-warning';
      case 'Medium': return 'badge-primary';
      case 'Low': return 'badge-gray';
      default: return 'badge-gray';
    }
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

  const handleAddProject = () => {
    setShowAddModal(true);
  };

  const handleEditProject = (project) => {
    setSelectedProject(project);
    setShowEditModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedProject(null);
  };

  const handleAddProjectSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const projectData = {
      name: formElements.name.value,
      description: formElements.description.value || null,
      clientId: formElements.clientId.value,
      startDate: formElements.startDate.value,
      endDate: formElements.endDate.value,
      status: formElements.status.value,
      priority: formElements.priority.value,
      budget: formElements.budget.value ? parseFloat(formElements.budget.value) : null,
      teamMembers: Array.from(formElements.teamMembers)
        .filter(checkbox => checkbox.checked)
        .map(checkbox => ({ user: checkbox.value }))
    };

    // Basic validation
    if (!projectData.name || !projectData.clientId || !projectData.startDate || !projectData.endDate) {
      alert('Please fill in all required fields');
      return;
    }

    createProjectMutation.mutate(projectData);
  };

  const handleEditProjectSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const projectData = {
      name: formElements.name.value,
      description: formElements.description.value || null,
      clientId: formElements.clientId.value,
      startDate: formElements.startDate.value,
      endDate: formElements.endDate.value,
      status: formElements.status.value,
      priority: formElements.priority.value,
      budget: formElements.budget.value ? parseFloat(formElements.budget.value) : null,
      progress: formElements.progress.value ? parseInt(formElements.progress.value) : 0
    };

    // Basic validation
    if (!projectData.name || !projectData.clientId || !projectData.startDate || !projectData.endDate) {
      alert('Please fill in all required fields');
      return;
    }

    updateProjectMutation.mutate({ id: selectedProject._id, projectData });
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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load projects</h3>
        <p className="text-gray-600">Please try refreshing the page.</p>
      </div>
    );
  }

  const projects = data?.projects || [];
  const pagination = data?.pagination || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="mt-2 text-sm text-gray-700">
            Track and manage all your active projects.
          </p>
        </div>
        {isAdminOrPM() && (
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            <button onClick={handleAddProject} className="btn-primary">
              <PlusIcon className="h-5 w-5 mr-2" />
              New Project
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
                placeholder="Search projects... (min 3 characters)"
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
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
              className="input w-32"
            >
              <option value="">All Priority</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <div key={project._id} className="card hover:shadow-medium transition-shadow">
            <div className="card-body">
              <div className="flex items-start justify-between">
                <h3 className="text-lg font-medium text-gray-900 truncate">
                  {project.name}
                </h3>
                <span className={`badge ${getStatusColor(project.status)} ml-2`}>
                  {project.status}
                </span>
              </div>
              
              <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                {project.description || 'No description available'}
              </p>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Client:</span>
                  <span className="font-medium text-gray-900">
                    {project.clientId?.name}
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Priority:</span>
                  <span className={`badge ${getPriorityColor(project.priority)}`}>
                    {project.priority}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Progress:</span>
                  <span className="font-medium text-gray-900">
                    {project.progress || 0}%
                  </span>
                </div>

                {project.budget && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Budget:</span>
                    <span className="font-medium text-gray-900">
                      ${project.budget.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                  <span>Progress</span>
                  <span>{project.progress || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${project.progress || 0}%` }}
                  />
                </div>
              </div>

              {/* Team Members */}
              {project.teamMembers && project.teamMembers.length > 0 && (
                <div className="mt-4">
                  <span className="text-sm text-gray-500">Team:</span>
                  <div className="flex -space-x-2 mt-1">
                    {project.teamMembers.slice(0, 3).map((member, index) => (
                      <div
                        key={index}
                        className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white text-xs font-medium"
                        title={member.user?.name}
                      >
                        {member.user?.name?.charAt(0)}
                      </div>
                    ))}
                    {project.teamMembers.length > 3 && (
                      <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs font-medium">
                        +{project.teamMembers.length - 3}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Dates */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>
                    Start: {new Date(project.startDate).toLocaleDateString()}
                  </span>
                  <span>
                    End: {new Date(project.endDate).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              {isAdminOrPM() && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-end space-x-2">
                    <button 
                      onClick={() => handleEditProject(project)}
                      className="text-primary-600 hover:text-primary-900 text-sm font-medium"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {projects.length === 0 && (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No projects found</h3>
          <p className="text-gray-600 mb-4">
            {search || filters.status || filters.priority
              ? 'Try adjusting your search or filters.'
              : 'Create your first project to get started.'}
          </p>
          {isAdminOrPM() && (
            <button className="btn-primary">
              <PlusIcon className="h-5 w-5 mr-2" />
              Create Project
            </button>
          )}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center">
          <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="btn-secondary disabled:opacity-50"
            >
              Previous
            </button>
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
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === pagination.pages}
              className="btn-secondary disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        </div>
      )}

      {/* Add Project Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[700px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Create New Project</h3>
                <button
                  onClick={handleCloseAddModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleAddProjectSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Project Name *</label>
                    <input
                      name="name"
                      type="text"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter project name"
                    />
                  </div>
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
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter project description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Start Date *</label>
                    <input
                      name="startDate"
                      type="date"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">End Date *</label>
                    <input
                      name="endDate"
                      type="date"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Planning">Planning</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Priority</label>
                    <select 
                      name="priority"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Budget</label>
                    <input
                      name="budget"
                      type="number"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter budget"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Team Members</label>
                  <div className="mt-2 space-y-2">
                    <label className="flex items-center">
                      <input 
                        name="teamMembers"
                        type="checkbox" 
                        value="alice"
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" 
                      />
                      <span className="ml-2 text-sm text-gray-900">Alice Designer</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        name="teamMembers"
                        type="checkbox" 
                        value="bob"
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" 
                      />
                      <span className="ml-2 text-sm text-gray-900">Bob Developer</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        name="teamMembers"
                        type="checkbox" 
                        value="charlie"
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" 
                      />
                      <span className="ml-2 text-sm text-gray-900">Charlie Frontend</span>
                    </label>
                  </div>
                </div>
              </form>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  className="btn-secondary"
                  disabled={createProjectMutation.isLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-primary"
                  disabled={createProjectMutation.isLoading}
                >
                  {createProjectMutation.isLoading ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditModal && selectedProject && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[700px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit Project</h3>
                <button
                  onClick={handleCloseEditModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleEditProjectSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Project Name *</label>
                    <input
                      name="name"
                      type="text"
                      required
                      defaultValue={selectedProject.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter project name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Client *</label>
                    <select 
                      name="clientId"
                      required
                      defaultValue={selectedProject.clientId?._id}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select client</option>
                      <option value="healthplus">HealthPlus Medical</option>
                      <option value="edutech">EduTech Learning</option>
                      <option value="techcorp">TechCorp Solutions</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={selectedProject.description}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter project description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Start Date *</label>
                    <input
                      name="startDate"
                      type="date"
                      required
                      defaultValue={selectedProject.startDate ? new Date(selectedProject.startDate).toISOString().split('T')[0] : ''}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">End Date *</label>
                    <input
                      name="endDate"
                      type="date"
                      required
                      defaultValue={selectedProject.endDate ? new Date(selectedProject.endDate).toISOString().split('T')[0] : ''}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status"
                      defaultValue={selectedProject.status}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Planning">Planning</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Priority</label>
                    <select 
                      name="priority"
                      defaultValue={selectedProject.priority}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Budget</label>
                    <input
                      name="budget"
                      type="number"
                      defaultValue={selectedProject.budget}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="Enter budget"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Progress (%)</label>
                    <input
                      name="progress"
                      type="number"
                      min="0"
                      max="100"
                      defaultValue={selectedProject.progress || 0}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      placeholder="0-100"
                    />
                  </div>
                </div>
              </form>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  className="btn-secondary"
                  disabled={updateProjectMutation.isLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-primary"
                  disabled={updateProjectMutation.isLoading}
                >
                  {updateProjectMutation.isLoading ? 'Updating...' : 'Update Project'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
