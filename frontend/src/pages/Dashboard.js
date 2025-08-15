import React from 'react';
import { useQuery } from 'react-query';
import { 
  UsersIcon, 
  FolderIcon, 
  CheckSquareIcon, 
  FileTextIcon,
  TrendingUpIcon,
  AlertCircleIcon,
  CalendarIcon,
  DollarSignIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/apiClient';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const Dashboard = () => {
  const { user, isAdminOrPM } = useAuth();

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery(
    ['dashboard'],
    async () => {
      const response = await api.get('/dashboard');
      return response.data;
    },
    {
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  );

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
        <AlertCircleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load dashboard</h3>
        <p className="text-gray-600">Please try refreshing the page.</p>
      </div>
    );
  }

  const stats = dashboardData || {};

  const statCards = [
    {
      name: 'Total Clients',
      value: stats.totalClients || 0,
      icon: UsersIcon,
      color: 'bg-blue-500',
      change: stats.clientsChange || 0,
      visible: isAdminOrPM(),
    },
    {
      name: 'Active Projects',
      value: stats.activeProjects || 0,
      icon: FolderIcon,
      color: 'bg-green-500',
      change: stats.projectsChange || 0,
      visible: true,
    },
    {
      name: 'Pending Tasks',
      value: stats.pendingTasks || 0,
      icon: CheckSquareIcon,
      color: 'bg-yellow-500',
      change: stats.tasksChange || 0,
      visible: true,
    },
    {
      name: 'Outstanding Invoices',
      value: stats.outstandingInvoices || 0,
      icon: FileTextIcon,
      color: 'bg-red-500',
      change: stats.invoicesChange || 0,
      visible: isAdminOrPM(),
    },
  ].filter(stat => stat.visible);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name}!
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Here's what's happening with your projects today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <div key={stat.name} className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className={`w-8 h-8 ${stat.color} rounded-md flex items-center justify-center`}>
                    <stat.icon className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {stat.name}
                    </dt>
                    <dd className="flex items-baseline">
                      <div className="text-2xl font-semibold text-gray-900">
                        {stat.value}
                      </div>
                      {stat.change !== 0 && (
                        <div className={`ml-2 flex items-baseline text-sm font-semibold ${
                          stat.change > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          <TrendingUpIcon className="h-4 w-4 mr-1" />
                          {Math.abs(stat.change)}%
                        </div>
                      )}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
          </div>
          <div className="card-body">
            {stats.recentActivity && stats.recentActivity.length > 0 ? (
              <div className="space-y-3">
                {stats.recentActivity.slice(0, 5).map((activity, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-2 h-2 bg-primary-500 rounded-full mt-2"></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900">{activity.description}</p>
                      <p className="text-xs text-gray-500">{activity.timeAgo}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No recent activity</p>
            )}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Upcoming Deadlines</h3>
          </div>
          <div className="card-body">
            {stats.upcomingDeadlines && stats.upcomingDeadlines.length > 0 ? (
              <div className="space-y-3">
                {stats.upcomingDeadlines.slice(0, 5).map((item, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CalendarIcon className="h-5 w-5 text-gray-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.dueDate}</p>
                    </div>
                    <div className={`px-2 py-1 text-xs rounded-full ${
                      item.priority === 'High' 
                        ? 'bg-red-100 text-red-800'
                        : item.priority === 'Medium'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {item.priority}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No upcoming deadlines</p>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      {isAdminOrPM() && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Project Status Chart */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Project Status Overview</h3>
            </div>
            <div className="card-body">
              {stats.projectStatusChart ? (
                <div className="space-y-4">
                  {Object.entries(stats.projectStatusChart).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">{status}</span>
                      <span className="text-sm text-gray-900">{count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No project data available</p>
              )}
            </div>
          </div>

          {/* Revenue Chart */}
          <div className="card">
            <div className="card-header">
              <h3 className="text-lg font-medium text-gray-900">Revenue Overview</h3>
            </div>
            <div className="card-body">
              {stats.revenueOverview ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Total Invoiced</span>
                    <span className="text-sm font-medium text-gray-900">
                      ${stats.revenueOverview.totalInvoiced?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Total Paid</span>
                    <span className="text-sm font-medium text-green-600">
                      ${stats.revenueOverview.totalPaid?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Outstanding</span>
                    <span className="text-sm font-medium text-red-600">
                      ${stats.revenueOverview.outstanding?.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No revenue data available</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
