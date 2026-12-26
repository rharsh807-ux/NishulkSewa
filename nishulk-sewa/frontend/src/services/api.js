import axios from "axios";
import { SERVER_URL } from "./config";

const API = axios.create({
  baseURL: `${SERVER_URL}/api`,
});


// TOKEN INTERCEPTOR
API.interceptors.request.use((req) => {

  const token = localStorage.getItem("token");

  if (token) {

    req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
});

export default API;