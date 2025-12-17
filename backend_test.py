#!/usr/bin/env python3
"""
Backend API Testing for Quebec Maple Syrup Farm Quote Calculator
Tests all endpoints: health, settings, admin login, and quote calculation
"""

import requests
import sys
import json
from datetime import datetime

class MapleQuoteAPITester:
    def __init__(self, base_url="https://maple-cost-calc.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
            self.failed_tests.append({"test": name, "error": details})
    
    def test_health_endpoint(self):
        """Test /api/health endpoint"""
        try:
            response = requests.get(f"{self.api_url}/health", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Response: {data}"
            self.log_test("Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("Health Check", False, str(e))
            return False
    
    def test_settings_endpoint(self):
        """Test /api/settings endpoint"""
        try:
            response = requests.get(f"{self.api_url}/settings", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                # Verify required fields
                required_fields = ['base_address', 'rate_per_km', 'ingeo_min_per_tap', 
                                 'ingeo_max_per_tap', 'client_min_per_tap', 'client_max_per_tap']
                missing_fields = [field for field in required_fields if field not in data]
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
                else:
                    details += f", All required fields present"
                    
            self.log_test("Settings Retrieval", success, details)
            return success, response.json() if success else {}
        except Exception as e:
            self.log_test("Settings Retrieval", False, str(e))
            return False, {}
    
    def test_admin_login(self, password="ingeo2024"):
        """Test /api/admin/login endpoint"""
        try:
            # Test correct password
            response = requests.post(
                f"{self.api_url}/admin/login",
                json={"password": password},
                timeout=10
            )
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if data.get("success"):
                    details += ", Login successful"
                else:
                    success = False
                    details += ", Login response invalid"
            
            self.log_test("Admin Login (Correct Password)", success, details)
            
            # Test incorrect password
            response = requests.post(
                f"{self.api_url}/admin/login",
                json={"password": "wrong_password"},
                timeout=10
            )
            wrong_pass_success = response.status_code == 401
            wrong_details = f"Status: {response.status_code} (Expected 401)"
            
            self.log_test("Admin Login (Wrong Password)", wrong_pass_success, wrong_details)
            
            return success and wrong_pass_success
            
        except Exception as e:
            self.log_test("Admin Login", False, str(e))
            return False
    
    def test_quote_calculation(self):
        """Test /api/quote endpoint with Quebec address"""
        test_data = {
            "client_name": "Jean Tremblay",
            "maple_grove_name": "Érablière du Test",
            "phone": "(418) 555-1234",
            "email": "test@example.com",
            "maple_grove_address": "123 Chemin de l'Érable, Saint-Prosper, QC",
            "num_taps": 1000
        }
        
        try:
            response = requests.post(
                f"{self.api_url}/quote",
                json=test_data,
                timeout=30  # Longer timeout for geocoding and distance calculation
            )
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                # Verify required response fields
                required_fields = ['quote_id', 'distance_km', 'distance_km_round_trip',
                                 'ingeo_cost_min', 'ingeo_cost_max', 'client_cost_min', 'client_cost_max']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    success = False
                    details += f", Missing response fields: {missing_fields}"
                else:
                    # Verify calculations make sense
                    if data['distance_km'] <= 0:
                        success = False
                        details += ", Invalid distance calculation"
                    elif data['ingeo_cost_min'] <= data['client_cost_min']:
                        success = False
                        details += ", inGéo costs should be higher (includes distance)"
                    else:
                        details += f", Distance: {data['distance_km']}km, inGéo: ${data['ingeo_cost_min']:.2f}-${data['ingeo_cost_max']:.2f}, Client: ${data['client_cost_min']:.2f}-${data['client_cost_max']:.2f}"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Raw response: {response.text[:200]}"
            
            self.log_test("Quote Calculation", success, details)
            return success, response.json() if success else {}
            
        except Exception as e:
            self.log_test("Quote Calculation", False, str(e))
            return False, {}
    
    def test_settings_update(self):
        """Test /api/settings PUT endpoint"""
        try:
            # First get current settings
            get_response = requests.get(f"{self.api_url}/settings", timeout=10)
            if get_response.status_code != 200:
                self.log_test("Settings Update (GET first)", False, "Could not retrieve current settings")
                return False
            
            # Test updating rate_per_km
            update_data = {"rate_per_km": 0.80}
            response = requests.put(
                f"{self.api_url}/settings",
                json=update_data,
                timeout=10
            )
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                if data.get('rate_per_km') == 0.80:
                    details += ", Rate updated successfully"
                else:
                    success = False
                    details += f", Rate not updated correctly: {data.get('rate_per_km')}"
            
            self.log_test("Settings Update", success, details)
            return success
            
        except Exception as e:
            self.log_test("Settings Update", False, str(e))
            return False
    
    def test_geocode_endpoint(self):
        """Test /api/geocode endpoint"""
        try:
            test_address = "123 Rue Principale, Québec, QC"
            response = requests.post(
                f"{self.api_url}/geocode",
                json={"address": test_address},
                timeout=15
            )
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                required_fields = ['latitude', 'longitude', 'full_address']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
                else:
                    # Verify coordinates are reasonable for Quebec
                    lat, lon = data['latitude'], data['longitude']
                    if not (45 <= lat <= 62 and -79 <= lon <= -57):
                        success = False
                        details += f", Coordinates outside Quebec range: {lat}, {lon}"
                    else:
                        details += f", Geocoded to: {lat:.4f}, {lon:.4f}"
            
            self.log_test("Geocode Endpoint", success, details)
            return success
            
        except Exception as e:
            self.log_test("Geocode Endpoint", False, str(e))
            return False
    
    def run_all_tests(self):
        """Run all API tests"""
        print("🍁 Starting Quebec Maple Syrup Farm Quote Calculator API Tests")
        print(f"🌐 Testing API at: {self.api_url}")
        print("=" * 60)
        
        # Test basic connectivity
        health_ok = self.test_health_endpoint()
        
        # Test settings
        settings_ok, settings_data = self.test_settings_endpoint()
        
        # Test admin authentication
        admin_ok = self.test_admin_login()
        
        # Test geocoding
        geocode_ok = self.test_geocode_endpoint()
        
        # Test settings update
        update_ok = self.test_settings_update()
        
        # Test quote calculation (most complex)
        quote_ok, quote_data = self.test_quote_calculation()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failed in self.failed_tests:
                print(f"  • {failed['test']}: {failed['error']}")
        
        # Determine overall success
        critical_tests = [health_ok, settings_ok, admin_ok, quote_ok]
        overall_success = all(critical_tests)
        
        if overall_success:
            print("\n🎉 All critical API endpoints are working!")
        else:
            print("\n⚠️  Some critical API endpoints have issues")
        
        return overall_success, {
            "tests_run": self.tests_run,
            "tests_passed": self.tests_passed,
            "failed_tests": self.failed_tests,
            "critical_endpoints_ok": overall_success
        }

def main():
    """Main test execution"""
    tester = MapleQuoteAPITester()
    success, results = tester.run_all_tests()
    
    # Save results to file for reference
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    results_file = f"/app/test_reports/backend_test_results_{timestamp}.json"
    
    try:
        with open(results_file, 'w') as f:
            json.dump(results, f, indent=2)
        print(f"\n📄 Test results saved to: {results_file}")
    except Exception as e:
        print(f"\n⚠️  Could not save results: {e}")
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())