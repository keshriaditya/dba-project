import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { apiClient } from '../services/apiClient';

const AuthContext = createContext();

// Initial state
const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isAuthenticated: false,
  isLoading: true,
  permissions: null,
};

// Actions
const authActions = {
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_LOADING: 'SET_LOADING',
  UPDATE_USER: 'UPDATE_USER',
  SET_PERMISSIONS: 'SET_PERMISSIONS',
  TOKEN_REFRESH: 'TOKEN_REFRESH',
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case authActions.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        refreshToken: action.payload.refreshToken,
        isAuthenticated: true,
        isLoading: false,
      };
    
    case authActions.LOGOUT:
      return {
        ...state,
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        permissions: null,
      };
    
    case authActions.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
    
    case authActions.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    
    case authActions.SET_PERMISSIONS:
      return {
        ...state,
        permissions: action.payload,
      };
    
    case authActions.TOKEN_REFRESH:
      return {
        ...state,
        token: action.payload.token,
        refreshToken: action.payload.refreshToken,
      };
    
    default:
      return state;
  }
};

// AuthProvider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check if user is authenticated on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('token');
      
      if (token) {
        try {
          // Set token in axios defaults
          apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          // Get current user
          const response = await apiClient.get('/auth/me');
          const user = response.data.data.user;
          
          dispatch({
            type: authActions.LOGIN_SUCCESS,
            payload: {
              user,
              token,
              refreshToken: localStorage.getItem('refreshToken'),
            },
          });
          
          // Get user permissions
          const permissionsResponse = await apiClient.get('/auth/permissions');
          dispatch({
            type: authActions.SET_PERMISSIONS,
            payload: permissionsResponse.data.data,
          });
          
        } catch (error) {
          console.error('Auth initialization failed:', error);
          logout();
        }
      } else {
        dispatch({ type: authActions.SET_LOADING, payload: false });
      }
    };

    initializeAuth();
  }, []);

  // Login function
  const login = async (credentials) => {
    try {
      dispatch({ type: authActions.SET_LOADING, payload: true });
      
      const response = await apiClient.post('/auth/login', credentials);
      const { user, token, refreshToken } = response.data.data;
      
      // Store tokens
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);
      
      // Set token in axios defaults
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      dispatch({
        type: authActions.LOGIN_SUCCESS,
        payload: { user, token, refreshToken },
      });
      
      // Get user permissions
      const permissionsResponse = await apiClient.get('/auth/permissions');
      dispatch({
        type: authActions.SET_PERMISSIONS,
        payload: permissionsResponse.data.data,
      });
      
      return { success: true };
    } catch (error) {
      dispatch({ type: authActions.SET_LOADING, payload: false });
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      if (state.token) {
        await apiClient.post('/auth/logout');
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear tokens
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      
      // Remove token from axios defaults
      delete apiClient.defaults.headers.common['Authorization'];
      
      dispatch({ type: authActions.LOGOUT });
    }
  };

  // Update user function
  const updateUser = (userData) => {
    dispatch({
      type: authActions.UPDATE_USER,
      payload: userData,
    });
  };

  // Change password function
  const changePassword = async (passwordData) => {
    try {
      await apiClient.put('/auth/change-password', passwordData);
      return { success: true };
    } catch (error) {
      throw error;
    }
  };

  // Update profile function
  const updateProfile = async (profileData) => {
    try {
      const response = await apiClient.put('/auth/me', profileData);
      const updatedUser = response.data.data.user;
      
      updateUser(updatedUser);
      return { success: true, user: updatedUser };
    } catch (error) {
      throw error;
    }
  };

  // Token refresh function
  const refreshTokens = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await apiClient.post('/auth/refresh', { refreshToken });
      const { token: newToken, refreshToken: newRefreshToken } = response.data.data;

      // Update stored tokens
      localStorage.setItem('token', newToken);
      localStorage.setItem('refreshToken', newRefreshToken);

      // Update axios default header
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      dispatch({
        type: authActions.TOKEN_REFRESH,
        payload: { token: newToken, refreshToken: newRefreshToken },
      });

      return newToken;
    } catch (error) {
      console.error('Token refresh failed:', error);
      logout();
      throw error;
    }
  };

  // Check permission function
  const hasPermission = (resource, action) => {
    if (!state.permissions) return false;
    
    const resourcePermissions = state.permissions.permissions[resource];
    if (!resourcePermissions) return false;
    
    return resourcePermissions.includes(action);
  };

  // Check role function
  const hasRole = (roles) => {
    if (!state.user) return false;
    
    const userRoles = Array.isArray(roles) ? roles : [roles];
    return userRoles.includes(state.user.role);
  };

  // Check if user is admin
  const isAdmin = () => {
    return state.user?.role === 'Admin';
  };

  // Check if user is admin or PM
  const isAdminOrPM = () => {
    return ['Admin', 'PM'].includes(state.user?.role);
  };

  const value = {
    ...state,
    login,
    logout,
    updateUser,
    changePassword,
    updateProfile,
    refreshTokens,
    hasPermission,
    hasRole,
    isAdmin,
    isAdminOrPM,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
