import axios from 'axios';

const instance = axios.create({
  baseURL: '/api/api',
  withCredentials: true,
});

export default instance;
