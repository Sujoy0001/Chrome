# Production Deployment Guide: AWS Hosting & Firebase Credentials Setup

This guide provides step-by-step instructions to take your AuraPaper Chrome override project from local development to production on **Amazon Web Services (AWS)** using **Firebase Authentication**.

---

## 1. Firebase Google Authentication Configuration

To activate live Google Sign-In on your production URL:

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project (or click **Create a project**).
3. In the sidebar, click **Authentication** and navigate to the **Sign-in method** tab.
4. Click **Add new provider** and select **Google**. Enable it, configure your support email, and save.
5. Scroll down to **Authorized domains** on the same Authentication page.
6. Click **Add domain** and input:
   - Your local development URL: `localhost` (already authorized by default).
   - Your production AWS domain (e.g. `yourdomain.com` or your AWS CloudFront subdomain `dxxxxxxx.cloudfront.net`).
7. Navigate to your Firebase project settings (cog icon -> **Project settings**).
8. Copy the **Firebase Config SDK CDN** config block and paste it into `website/app.js` under the `firebaseConfig` variable:
   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_LIVE_API_KEY",
     authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT_ID.appspot.com",
     messagingSenderId: "YOUR_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

---

## 2. Website Hosting: AWS S3 + CloudFront

Because the Companion Website is a static HTML/CSS/JS client-side application, the most cost-effective, secure, and fast way to host it is on **Amazon S3** cached globally by **Amazon CloudFront** (CDN).

### Step 2.1: Create Amazon S3 Bucket
1. Log in to the [AWS Management Console](https://aws.amazon.com/console/).
2. Open the **Amazon S3** service dashboard.
3. Click **Create bucket**.
4. Set a unique **Bucket name** (e.g. `aurapaper-website-portal`).
5. Choose your desired AWS Region.
6. Keep **Block all public access** checked (this is AWS security best practice; CloudFront will access the bucket securely using an Origin Access Control).
7. Scroll to the bottom and click **Create bucket**.

### Step 2.2: Create AWS CloudFront Distribution
1. Open the **Amazon CloudFront** service dashboard.
2. Click **Create distribution**.
3. Under **Origin domain**, select your newly created S3 bucket from the dropdown.
4. Under **Origin access**, select **Origin access control settings (recommended)**.
   - Click **Create control setting**, name it, and save (this enables S3 to restrict access to only CloudFront).
5. Under **Viewer protocol policy**, select **Redirect HTTP to HTTPS** (forces SSL).
6. Under **Default root object**, type `index.html`.
7. Scroll down to **Web Application Firewall (WAF)**. Select **Do not enable security protections** for testing, or configure standard AWS WAF rules to protect your site.
8. Click **Create distribution**.
9. Once created, CloudFront will display an alert: *"The S3 bucket policy needs to be updated..."*. Click **Copy policy**, then navigate to your S3 bucket's **Permissions** tab, edit the **Bucket policy**, paste the copied JSON policy, and click **Save changes**.

### Step 2.3: Upload Website Code
1. Open your S3 bucket.
2. Click **Upload**.
3. Drag and drop the *entire contents* of your `website/` directory (`index.html`, `style.css`, `app.js`) directly into the bucket.
4. Verify files are in the bucket root.
5. In CloudFront, copy your **Distribution domain name** (e.g. `d12345678abcdef.cloudfront.net`). Open this URL in any browser. Your live premium portal is online!

---

## 3. FastAPI Backend: AWS App Runner

**AWS App Runner** is a fully managed containerized service that makes it trivial to deploy production web servers directly from a GitHub repository or a Dockerfile.

### Step 3.1: Package with Dockerfile
To host your FastAPI application on AWS App Runner, create a lightweight `Dockerfile` in your `server/` directory:
```dockerfile
FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Step 3.2: Create App Runner Service
1. Open the **AWS App Runner** dashboard.
2. Click **Create service**.
3. Select your deployment source:
   - **Source code repository**: Connect your GitHub repository (recommended, triggers automatic redeployments on push).
   - **Container registry**: Deploy an image pushed to AWS ECR.
4. If using Source code repository:
   - Choose repository and branch (`main`).
   - Select **Runtime: Python 3**.
   - Input build commands: `pip install -r requirements.txt`
   - Input start command: `uvicorn main:app --host 0.0.0.0 --port 8000`
   - Set **Port: 8000**.
5. Choose resource scale:
   - Set **vCPU: 1 vCPU** and **Memory: 2 GB** (optimal for lightweight FastAPI).
6. Click **Create and deploy**. AWS will build, secure, and assign a public SSL URL to your server (e.g., `https://xxxxxx.us-east-1.awsapprunner.com`).
7. Update `website/app.js`'s `BACKEND_URL` variable to point to this new AWS App Runner URL:
   ```javascript
   const BACKEND_URL = "https://xxxxxx.us-east-1.awsapprunner.com";
   ```

---

## 4. Production Domain & SSL (AWS Route 53 + ACM)

If you own a custom domain (e.g. `yourdomain.com` purchased on Route 53, GoDaddy, or Namecheap):

1. **Request Certificate**: Open **AWS Certificate Manager (ACM)**, request a public certificate for your domain (`yourdomain.com` and `*.yourdomain.com`), and validate using DNS records.
2. **Link CloudFront to Custom Domain**: Edit your CloudFront distribution settings.
   - Under **Alternate domain name (CNAME)**, add `yourdomain.com` or `portal.yourdomain.com`.
   - Under **Custom SSL certificate**, select the validated ACM certificate.
3. **Route 53 DNS Record**:
   - Open **AWS Route 53** hosted zone for your domain.
   - Click **Create record**.
   - Choose **Simple routing** -> **Define simple record**.
   - Set record name (e.g., `portal.yourdomain.com`).
   - Choose **Value/Route traffic to**: **Alias to CloudFront distribution**.
   - Select your CloudFront distribution from the dropdown and save.
   
Your premium extension web portal is now fully deployed on your custom domain, secured with HTTPS, and backed by global CDN edge caching!
