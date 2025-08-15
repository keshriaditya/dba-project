import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { PlusIcon, SearchIcon, CalendarIcon } from 'lucide-react';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Tasks = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    priority: ''
  });
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { isAdminOrPM } = useAuth();

  const queryClient = useQueryClient();

  // Mutation for creating task
  const createTaskMutation = useMutation(
    async (taskData) => {
      const response = await api.post('/tasks', taskData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['tasks']);
        setShowAddModal(false);
        alert('Task created successfully!');
      },
      onError: (error) => {
        alert('Error creating task: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  // Mutation for updating task
  const updateTaskMutation = useMutation(
    async ({ id, taskData }) => {
      const response = await api.put(`/tasks/${id}`, taskData);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['tasks']);
        setShowEditModal(false);
        setSelectedTask(null);
        alert('Task updated successfully!');
      },
      onError: (error) => {
        alert('Error updating task: ' + (error.response?.data?.message || 'Unknown error'));
      }
    }
  );

  const { data, isLoading, error } = useQuery(
    ['tasks', { page, search, ...filters }],
    async () => {
      const params = {
        page,
        limit: 20,
        ...(search && { search }),
        ...filters
      };
      const response = await api.get('/tasks', params);
      return response.data;
    }
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'badge-warning';
      case 'In Progress': return 'badge-primary';
      case 'Under Review': return 'badge-warning';
      case 'Done': return 'badge-success';
      case 'Cancelled': return 'badge-gray';
      default: return 'badge-gray';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Critical': return 'text-red-600';
      case 'High': return 'text-orange-600';
      case 'Medium': return 'text-blue-600';
      case 'Low': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date() && dueDate;
  };

  const handleViewTask = (task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleEditTask = (task) => {
    setSelectedTask(task);
    setShowEditModal(true);
  };

  const handleAddTask = () => {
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
    setSelectedTask(null);
    setShowTaskModal(false);
    setShowEditModal(false);
    setShowAddModal(false);
  };

  const handleAddTaskSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const taskData = {
      title: formElements.title.value,
      description: formElements.description.value || null,
      projectId: formElements.projectId.value,
      assignedTo: formElements.assignedTo.value || null,
      status: formElements.status.value,
      priority: formElements.priority.value,
      category: formElements.category.value,
      dueDate: formElements.dueDate.value || null
    };

    // Basic validation
    if (!taskData.title || !taskData.projectId) {
      alert('Please fill in all required fields');
      return;
    }

    createTaskMutation.mutate(taskData);
  };

  const handleEditTaskSubmit = (e) => {
    e.preventDefault();
    const formElements = e.target.elements;
    
    const taskData = {
      title: formElements.title.value,
      description: formElements.description.value || null,
      projectId: formElements.projectId.value,
      assignedTo: formElements.assignedTo.value || null,
      status: formElements.status.value,
      priority: formElements.priority.value,
      category: formElements.category.value,
      dueDate: formElements.dueDate.value || null
    };

    // Basic validation
    if (!taskData.title || !taskData.projectId) {
      alert('Please fill in all required fields');
      return;
    }

    updateTaskMutation.mutate({ id: selectedTask._id, taskData });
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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load tasks</h3>
        <p className="text-gray-600">Please try refreshing the page.</p>
      </div>
    );
  }

  const tasks = data?.tasks || [];
  const pagination = data?.pagination || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage and track all your tasks and assignments.
          </p>
        </div>
        {isAdminOrPM() && (
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            <button onClick={handleAddTask} className="btn-primary">
              <PlusIcon className="h-5 w-5 mr-2" />
              New Task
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
                placeholder="Search tasks... (min 3 characters)"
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
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Under Review">Under Review</option>
              <option value="Done">Done</option>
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

      {/* Tasks List */}
      <div className="card">
        <div className="divide-y divide-gray-200">
          {tasks.map((task) => (
            <div key={task._id} className="p-6 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-medium text-gray-900 truncate">
                      {task.title}
                    </h3>
                    <span className={`badge ${getStatusColor(task.status)}`}>
                      {task.status}
                    </span>
                    {isOverdue(task.dueDate) && task.status !== 'Done' && (
                      <span className="badge badge-danger">Overdue</span>
                    )}
                  </div>
                  
                  {task.description && (
                    <p className="text-sm text-gray-600 mb-3">
                      {task.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <span className="font-medium">Project:</span>
                      <span>{task.projectId?.name}</span>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <span className="font-medium">Assigned to:</span>
                      <span>{task.assignedTo?.name}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <CalendarIcon className="h-4 w-4" />
                      <span>
                        Due: {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className={`flex items-center gap-1 ${getPriorityColor(task.priority)}`}>
                      <span className="font-medium">Priority:</span>
                      <span>{task.priority}</span>
                    </div>

                    {task.category && (
                      <div className="flex items-center gap-1">
                        <span className="font-medium">Category:</span>
                        <span>{task.category}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleViewTask(task)}
                    className="text-primary-600 hover:text-primary-900 text-sm font-medium"
                  >
                    View
                  </button>
                  {isAdminOrPM() && (
                    <button 
                      onClick={() => handleEditTask(task)}
                      className="text-gray-600 hover:text-gray-900 text-sm font-medium"
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {tasks.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks found</h3>
            <p className="text-gray-600 mb-4">
              {search || filters.status || filters.priority
                ? 'Try adjusting your search or filters.'
                : 'No tasks have been assigned yet.'}
            </p>
            {isAdminOrPM() && (
              <button className="btn-primary">
                <PlusIcon className="h-5 w-5 mr-2" />
                Create Task
              </button>
            )}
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
                  {[...Array(Math.min(pagination.pages, 5))].map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === pageNum
                            ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* View Task Modal */}
      {showTaskModal && selectedTask && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Task Details</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-xl font-medium text-gray-900 mb-2">{selectedTask.title}</h4>
                  <p className="text-sm text-gray-600">{selectedTask.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Project</label>
                    <p className="text-sm text-gray-900">{selectedTask.projectId?.name || 'No project'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Assigned To</label>
                    <p className="text-sm text-gray-900">{selectedTask.assignedTo?.name || 'Unassigned'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <p className="text-sm text-gray-900">
                      <span className={`badge ${getStatusColor(selectedTask.status)}`}>
                        {selectedTask.status}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Priority</label>
                    <p className={`text-sm font-medium ${getPriorityColor(selectedTask.priority)}`}>
                      {selectedTask.priority}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Due Date</label>
                    <p className="text-sm text-gray-900">
                      {selectedTask.dueDate ? new Date(selectedTask.dueDate).toLocaleDateString() : 'No due date'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Category</label>
                    <p className="text-sm text-gray-900">{selectedTask.category || 'General'}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Created</label>
                  <p className="text-sm text-gray-900">
                    {new Date(selectedTask.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                {isAdminOrPM() && (
                  <button 
                    onClick={() => handleEditTask(selectedTask)}
                    className="btn-primary"
                  >
                    Edit Task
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

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Create New Task</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleAddTaskSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Task Title *</label>
                  <input
                    name="title"
                    type="text"
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter task title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter task description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Project *</label>
                    <select 
                      name="projectId"
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select project</option>
                      <option value="healthplus">HealthPlus Patient Portal</option>
                      <option value="edutech">EduTech Mobile App</option>
                      <option value="techcorp">TechCorp Website Redesign</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Assign To</label>
                    <select 
                      name="assignedTo"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select assignee</option>
                      <option value="alice">Alice Designer</option>
                      <option value="bob">Bob Developer</option>
                      <option value="charlie">Charlie Frontend</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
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
                    <label className="block text-sm font-medium text-gray-700">Category</label>
                    <select 
                      name="category"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Development">Development</option>
                      <option value="Design">Design</option>
                      <option value="Testing">Testing</option>
                      <option value="Documentation">Documentation</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Due Date</label>
                  <input
                    name="dueDate"
                    type="date"
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                </div>
              </form>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn-secondary"
                  disabled={createTaskMutation.isLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-primary"
                  disabled={createTaskMutation.isLoading}
                >
                  {createTaskMutation.isLoading ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {showEditModal && selectedTask && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-[600px] shadow-lg rounded-lg bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit Task</h3>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              
              <form onSubmit={handleEditTaskSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Task Title *</label>
                  <input
                    name="title"
                    type="text"
                    required
                    defaultValue={selectedTask.title}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter task title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={selectedTask.description}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    placeholder="Enter task description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Project *</label>
                    <select 
                      name="projectId"
                      required
                      defaultValue={selectedTask.projectId?._id || selectedTask.projectId?.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select project</option>
                      <option value="healthplus">HealthPlus Patient Portal</option>
                      <option value="edutech">EduTech Mobile App</option>
                      <option value="techcorp">TechCorp Website Redesign</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Assign To</label>
                    <select 
                      name="assignedTo"
                      defaultValue={selectedTask.assignedTo?._id || selectedTask.assignedTo?.name}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="">Select assignee</option>
                      <option value="alice">Alice Designer</option>
                      <option value="bob">Bob Developer</option>
                      <option value="charlie">Charlie Frontend</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Status</label>
                    <select 
                      name="status"
                      defaultValue={selectedTask.status}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Priority</label>
                    <select 
                      name="priority"
                      defaultValue={selectedTask.priority}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Category</label>
                    <select 
                      name="category"
                      defaultValue={selectedTask.category}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    >
                      <option value="Development">Development</option>
                      <option value="Design">Design</option>
                      <option value="Testing">Testing</option>
                      <option value="Documentation">Documentation</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Due Date</label>
                  <input
                    name="dueDate"
                    type="date"
                    defaultValue={selectedTask.dueDate ? new Date(selectedTask.dueDate).toISOString().split('T')[0] : ''}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                </div>
              </form>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn-secondary"
                  disabled={updateTaskMutation.isLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-primary"
                  disabled={updateTaskMutation.isLoading}
                >
                  {updateTaskMutation.isLoading ? 'Updating...' : 'Update Task'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
