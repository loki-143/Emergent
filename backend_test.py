#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timezone, timedelta
import time

class ToolCompassAPITester:
    def __init__(self, base_url="https://toolcompass.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
    def log(self, message):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")
        
    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, auth_required=False):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
            
        if auth_required and self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'

        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}")
                self.log(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    'test': name,
                    'endpoint': endpoint,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:200]
                })
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'endpoint': endpoint,
                'error': str(e)
            })
            return False, {}

    def test_seed_data(self):
        """Seed the database with initial data"""
        self.log("🌱 Seeding database...")
        success, response = self.run_test(
            "Seed Database",
            "POST",
            "seed",
            200
        )
        return success

    def test_categories(self):
        """Test categories endpoint"""
        success, response = self.run_test(
            "Get Categories",
            "GET", 
            "categories",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            self.log(f"   Found {len(response)} categories")
            return True
        return False

    def test_tools_basic(self):
        """Test basic tools endpoint"""
        success, response = self.run_test(
            "Get All Tools",
            "GET",
            "tools",
            200
        )
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} tools")
            return True, response
        return False, []

    def test_tools_filters(self):
        """Test tools with various filters"""
        filters = [
            ("category=Coding Tools", "Filter by Category"),
            ("pricing=Free", "Filter by Pricing"),
            ("min_rating=4.5", "Filter by Rating"),
            ("search=GitHub", "Search Tools")
        ]
        
        for filter_param, test_name in filters:
            success, response = self.run_test(
                test_name,
                "GET",
                f"tools?{filter_param}",
                200
            )
            if success:
                self.log(f"   {test_name}: {len(response)} results")

    def test_tool_detail(self, tool_id):
        """Test individual tool detail"""
        success, response = self.run_test(
            "Get Tool Detail",
            "GET",
            f"tools/{tool_id}",
            200
        )
        return success

    def test_prompts(self):
        """Test prompts endpoint"""
        success, response = self.run_test(
            "Get All Prompts",
            "GET",
            "prompts",
            200
        )
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} prompts")
            return True, response
        return False, []

    def test_prompts_filter(self):
        """Test prompts with category filter"""
        success, response = self.run_test(
            "Filter Prompts by Category",
            "GET",
            "prompts?category=Writing",
            200
        )
        if success:
            self.log(f"   Writing prompts: {len(response)} results")

    def test_posts(self):
        """Test posts endpoint"""
        success, response = self.run_test(
            "Get All Posts",
            "GET",
            "posts",
            200
        )
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} posts")
            return True, response
        return False, []

    def create_test_user_session(self):
        """Create a test user and session for auth testing"""
        self.log("👤 Creating test user and session...")
        
        # Generate unique IDs
        timestamp = int(time.time())
        self.user_id = f"test-user-{timestamp}"
        self.session_token = f"test_session_{timestamp}"
        
        # MongoDB commands to create test user and session
        mongo_commands = f"""
        use('test_database');
        db.users.insertOne({{
          id: '{self.user_id}',
          email: 'test.user.{timestamp}@example.com',
          name: 'Test User {timestamp}',
          picture: 'https://via.placeholder.com/150',
          created_at: new Date().toISOString()
        }});
        db.user_sessions.insertOne({{
          user_id: '{self.user_id}',
          session_token: '{self.session_token}',
          expires_at: new Date(Date.now() + 7*24*60*60*1000).toISOString(),
          created_at: new Date().toISOString()
        }});
        """
        
        try:
            import subprocess
            result = subprocess.run(
                ['mongosh', '--eval', mongo_commands],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                self.log(f"✅ Test user created: {self.user_id}")
                self.log(f"✅ Session token: {self.session_token}")
                return True
            else:
                self.log(f"❌ Failed to create test user: {result.stderr}")
                return False
                
        except Exception as e:
            self.log(f"❌ Error creating test user: {str(e)}")
            return False

    def test_auth_me(self):
        """Test /auth/me endpoint"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            auth_required=True
        )
        if success and response.get('id') == self.user_id:
            self.log(f"   Authenticated as: {response.get('name')}")
            return True
        return False

    def test_auth_me_unauthorized(self):
        """Test /auth/me without token"""
        success, response = self.run_test(
            "Get Current User (Unauthorized)",
            "GET",
            "auth/me",
            401
        )
        return success

    def test_create_post(self):
        """Test creating a post"""
        post_data = {
            "title": f"Test Post {int(time.time())}",
            "content": "This is a test post created by the automated testing system."
        }
        
        success, response = self.run_test(
            "Create Post",
            "POST",
            "posts",
            200,
            data=post_data,
            auth_required=True
        )
        
        if success and response.get('id'):
            self.log(f"   Created post: {response.get('title')}")
            return True, response.get('id')
        return False, None

    def test_favourites_tools(self, tool_id):
        """Test tools favourites functionality"""
        # Get favourites (should be empty initially)
        success, response = self.run_test(
            "Get Favourite Tools (Empty)",
            "GET",
            "favourites/tools",
            200,
            auth_required=True
        )
        
        if not success:
            return False
            
        # Add to favourites
        success, response = self.run_test(
            "Add Tool to Favourites",
            "POST",
            "favourites/tools",
            200,
            data={"item_id": tool_id},
            auth_required=True
        )
        
        if not success:
            return False
            
        # Get favourites (should have 1 item)
        success, response = self.run_test(
            "Get Favourite Tools (With Items)",
            "GET",
            "favourites/tools",
            200,
            auth_required=True
        )
        
        if success and len(response) > 0:
            self.log(f"   Found {len(response)} favourite tools")
            
            # Remove from favourites
            success, response = self.run_test(
                "Remove Tool from Favourites",
                "DELETE",
                f"favourites/tools/{tool_id}",
                200,
                auth_required=True
            )
            return success
            
        return False

    def test_favourites_prompts(self, prompt_id):
        """Test prompts favourites functionality"""
        # Add to favourites
        success, response = self.run_test(
            "Add Prompt to Favourites",
            "POST",
            "favourites/prompts",
            200,
            data={"item_id": prompt_id},
            auth_required=True
        )
        
        if not success:
            return False
            
        # Get favourites
        success, response = self.run_test(
            "Get Favourite Prompts",
            "GET",
            "favourites/prompts",
            200,
            auth_required=True
        )
        
        if success and len(response) > 0:
            self.log(f"   Found {len(response)} favourite prompts")
            
            # Remove from favourites
            success, response = self.run_test(
                "Remove Prompt from Favourites",
                "DELETE",
                f"favourites/prompts/{prompt_id}",
                200,
                auth_required=True
            )
            return success
            
        return False

    def cleanup_test_data(self):
        """Clean up test user and session"""
        if not self.user_id:
            return
            
        self.log("🧹 Cleaning up test data...")
        
        mongo_commands = f"""
        use('test_database');
        db.users.deleteOne({{id: '{self.user_id}'}});
        db.user_sessions.deleteOne({{user_id: '{self.user_id}'}});
        db.posts.deleteMany({{user_id: '{self.user_id}'}});
        db.user_favourites.deleteMany({{user_id: '{self.user_id}'}});
        """
        
        try:
            import subprocess
            subprocess.run(['mongosh', '--eval', mongo_commands], timeout=30)
            self.log("✅ Test data cleaned up")
        except Exception as e:
            self.log(f"⚠️  Cleanup warning: {str(e)}")

    def run_all_tests(self):
        """Run comprehensive API tests"""
        self.log("🚀 Starting ToolCompass API Tests")
        self.log(f"   Base URL: {self.base_url}")
        
        # Test basic endpoints first
        self.log("\n📋 Testing Basic Endpoints...")
        self.test_seed_data()
        self.test_categories()
        
        tools_success, tools = self.test_tools_basic()
        if tools_success and tools:
            tool_id = tools[0]['id']
            self.test_tool_detail(tool_id)
        
        self.test_tools_filters()
        
        prompts_success, prompts = self.test_prompts()
        if prompts_success:
            self.test_prompts_filter()
        
        posts_success, posts = self.test_posts()
        
        # Test auth endpoints
        self.log("\n🔐 Testing Authentication...")
        self.test_auth_me_unauthorized()
        
        if self.create_test_user_session():
            self.test_auth_me()
            
            # Test auth-protected endpoints
            self.log("\n🔒 Testing Protected Endpoints...")
            post_id = None
            post_success, post_id = self.test_create_post()
            
            # Test favourites if we have data
            if tools_success and tools:
                self.test_favourites_tools(tools[0]['id'])
                
            if prompts_success and prompts:
                self.test_favourites_prompts(prompts[0]['id'])
        
        # Cleanup
        self.cleanup_test_data()
        
        # Print results
        self.print_results()
        
        return self.tests_passed == self.tests_run

    def print_results(self):
        """Print test results summary"""
        self.log(f"\n📊 Test Results:")
        self.log(f"   Total Tests: {self.tests_run}")
        self.log(f"   Passed: {self.tests_passed}")
        self.log(f"   Failed: {len(self.failed_tests)}")
        self.log(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            self.log(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                error_msg = test.get('error', f"Expected {test.get('expected')}, got {test.get('actual')}")
                self.log(f"   - {test['test']}: {error_msg}")

def main():
    tester = ToolCompassAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())