/*
=================================================
CHAINSAW CLAY
GLOBAL AUTHENTICATION SYSTEM
PUBLIC / JS / AUTH.JS
=================================================
*/

const Auth = {

  /*
  ================================================
  CONFIGURATION
  ================================================
  */

  apiBase: "https://api.chainsawclay.com",

  tokenKey: "chainsaw_auth_token",
  userKey: "chainsaw_auth_user",

  loginPage:
    "/climbing-class/public/app/pages/login.html",

  staffLoginPage:
    "/staff/pages/login.html",

  staffSignupPage:
    "/staff/pages/signup.html",

  staffDashboard:
    "/staff/",

  /*
  ================================================
  TOKEN STORAGE
  ================================================
  */

  getToken() {
    return localStorage.getItem(
      this.tokenKey
    ) || "";
  },

  setToken(token) {
    if (!token) return;

    localStorage.setItem(
      this.tokenKey,
      token
    );
  },

  clearToken() {
    localStorage.removeItem(
      this.tokenKey
    );

    localStorage.removeItem(
      this.userKey
    );
  },

  /*
  ================================================
  USER STORAGE
  ================================================
  */

  getUser() {
    const raw = localStorage.getItem(
      this.userKey
    );

    if (!raw) return null;

    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setUser(user) {
    if (!user) return;

    localStorage.setItem(
      this.userKey,
      JSON.stringify(user)
    );
  },

  /*
  ================================================
  GLOBAL API REQUEST
  ================================================
  */

  async request(
    endpoint,
    options = {}
  ) {

    const url = endpoint.startsWith("http")
      ? endpoint
      : `${this.apiBase}${endpoint}`;

    const headers = new Headers(
      options.headers || {}
    );

    if (
      options.body &&
      !(options.body instanceof FormData) &&
      !headers.has("Content-Type")
    ) {
      headers.set(
        "Content-Type",
        "application/json"
      );
    }

    const response = await fetch(
      url,
      {
        ...options,
        headers
      }
    );

    const contentType =
      response.headers.get("content-type") || "";

    if (
      !contentType.includes("application/json")
    ) {
      throw new Error(
        "Invalid server response."
      );
    }

    const data = await response.json();

    if (
      !response.ok ||
      data?.success === false
    ) {
      throw new Error(
        data?.error ||
        "Request failed."
      );
    }

    return data;
  },

  /*
  ================================================
  EXISTING ACCOUNT LOGIN
  ================================================
  */

  async login(email, password) {

    if (!email || !password) {
      throw new Error(
        "Email and password are required."
      );
    }

    const data = await this.request(
      "/api/auth/login",
      {
        method: "POST",

        body: JSON.stringify({
          email: email.trim(),
          password
        })
      }
    );

    if (!data.token || !data.user) {
      throw new Error(
        "Invalid authentication response."
      );
    }

    this.setToken(data.token);

    this.setUser(data.user);

    return data;
  },

  /*
  ================================================
  FETCH CURRENT ACCOUNT
  ================================================
  */

  async fetchMe() {

    const token = this.getToken();

    if (!token) return null;

    try {

      const response = await fetch(
        `${this.apiBase}/api/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },
          cache: "no-store"
        }
      );

      if (!response.ok) {

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          this.clearToken();
        }

        return null;
      }

      const user = await response.json();

      this.setUser(user);

      return user;

    } catch (error) {

      console.error(
        "Authentication error:",
        error
      );

      return null;
    }
  },

  /*
  ================================================
  REQUIRE GLOBAL AUTH
  ================================================
  */

  async requireAuth() {

    const user = await this.fetchMe();

    if (!user) {

      window.location.replace(
        this.loginPage
      );

      return null;
    }

    return user;
  },

  /*
  ================================================
  AUTHENTICATED FETCH
  ================================================
  */

  async authFetch(
    url,
    options = {}
  ) {

    const token = this.getToken();

    const headers = new Headers(
      options.headers || {}
    );

    if (
      options.body &&
      !(options.body instanceof FormData) &&
      !headers.has("Content-Type")
    ) {
      headers.set(
        "Content-Type",
        "application/json"
      );
    }

    if (token) {
      headers.set(
        "Authorization",
        `Bearer ${token}`
      );
    }

    return fetch(
      url,
      {
        ...options,
        headers
      }
    );
  },

  /*
  ================================================
  STAFF API
  ================================================
  */

  async staffFetch(
    endpoint,
    options = {}
  ) {

    const path = endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`;

    const response = await fetch(
      `/api/staff${path}`,
      {
        ...options,
        credentials: "same-origin",
        cache: "no-store"
      }
    );

    const contentType =
      response.headers.get("content-type") || "";

    if (
      !contentType.includes("application/json")
    ) {
      throw new Error(
        "Staff authentication or API unavailable."
      );
    }

    const data = await response.json();

    if (
      !response.ok ||
      data?.success === false
    ) {
      throw new Error(
        data?.error ||
        "Staff request failed."
      );
    }

    return data;
  },

  /*
  ================================================
  FETCH STAFF PROFILE
  ================================================
  */

  async fetchStaffProfile() {

    try {

      const employee = await this.staffFetch(
        "/profile"
      );

      if (
        !employee ||
        !employee.id ||
        employee.status !== "active"
      ) {
        return null;
      }

      return employee;

    } catch (error) {

      console.error(
        "Staff authentication:",
        error
      );

      return null;
    }
  },

  /*
  ================================================
  REQUIRE STAFF AUTH
  ================================================
  */

  async requireStaffAuth() {

    const employee =
      await this.fetchStaffProfile();

    if (!employee) {

      window.location.replace(
        this.staffLoginPage
      );

      return null;
    }

    return employee;
  },

  /*
  ================================================
  STAFF LOGIN
  ================================================
  */

  async staffLogin(email) {

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      throw new Error(
        "Enter your email address."
      );
    }

    /*
    The email field does not authenticate
    the employee.

    Cloudflare Access handles sign-in.

    The Worker verifies the authenticated
    identity against staff_users in D1.
    */

    window.location.assign(
      this.staffDashboard
    );
  },

  /*
  ================================================
  STAFF SIGNUP / APPLICATION
  ================================================
  */

  async staffSignup(application) {

    if (
      !application ||
      typeof application !== "object"
    ) {
      throw new Error(
        "Application information is required."
      );
    }

    const requiredFields = [
      "full_name",
      "email",
      "phone"
    ];

    for (const field of requiredFields) {

      if (
        !String(
          application[field] || ""
        ).trim()
      ) {
        throw new Error(
          `${field.replaceAll("_", " ")} is required.`
        );
      }

    }

    /*
    Staff applications are submitted
    for administrative review.

    Submission does not create an
    authenticated employee account.
    */

    return this.request(
      "/api/staff/apply",
      {
        method: "POST",

        body: JSON.stringify(
          application
        )
      }
    );
  },

  /*
  ================================================
  STAFF APPLICATION STATUS
  ================================================
  */

  async getStaffApplicationStatus(
    applicationId
  ) {

    if (!applicationId) {
      throw new Error(
        "Application ID required."
      );
    }

    return this.request(
      `/api/staff/application-status/${
        encodeURIComponent(applicationId)
      }`
    );
  },

  /*
  ================================================
  GLOBAL LOGOUT
  ================================================
  */

  logout() {

    this.clearToken();

    window.location.replace(
      this.loginPage
    );
  },

  /*
  ================================================
  STAFF LOGOUT
  ================================================
  */

  staffLogout() {

    this.clearToken();

    window.location.assign(
      "/cdn-cgi/access/logout"
    );
  },

  /*
  ================================================
  PAGE REDIRECTION
  ================================================
  */

  goToStaffLogin() {

    window.location.assign(
      this.staffLoginPage
    );
  },

  goToStaffSignup() {

    window.location.assign(
      this.staffSignupPage
    );
  },

  goToStaffDashboard() {

    window.location.assign(
      this.staffDashboard
    );
  }

};

/*
=================================================
GLOBAL ACCESS
=================================================
*/

window.Auth = Auth;

/*
=================================================
STAFF LOGIN PAGE
=================================================
*/

function initializeStaffLogin() {

  const form = document.getElementById(
    "loginForm"
  );

  if (!form) return;

  const email = document.getElementById(
    "loginEmail"
  );

  const button = document.getElementById(
    "loginBtn"
  );

  const status = document.getElementById(
    "loginStatus"
  );

  form.addEventListener(
    "submit",
    async event => {

      event.preventDefault();

      button.disabled = true;

      status.textContent =
        "Opening secure staff login...";

      try {

        await Auth.staffLogin(
          email.value
        );

      } catch (error) {

        console.error(error);

        status.textContent =
          error.message;

        button.disabled = false;
      }

    }
  );

  /*
  ================================================
  CHECK EXISTING STAFF SESSION
  ================================================
  */

  Auth.fetchStaffProfile()
    .then(employee => {

      if (employee) {

        window.location.replace(
          Auth.staffDashboard
        );

      }

    })
    .catch(console.error);

}

/*
=================================================
INITIALIZE
=================================================
*/

if (
  document.readyState === "loading"
) {

  document.addEventListener(
    "DOMContentLoaded",
    initializeStaffLogin
  );

} else {

  initializeStaffLogin();

}

/*
=================================================
SYSTEM READY
=================================================
*/

console.log(
  "Chainsaw Clay Global Authentication Loaded"
);
