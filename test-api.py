#!/usr/bin/env python3
"""
Simple test script to verify all services are running
"""

import requests
import json
import time

def test_service(name, url, expected_status=200):
    """Test if a service is responding"""
    try:
        response = requests.get(url, timeout=5)
        if response.status_code == expected_status:
            print(f"✅ {name}: Running (Status: {response.status_code})")
            return True
        else:
            print(f"⚠️  {name}: Unexpected status {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ {name}: Not responding ({e})")
        return False

def test_api_endpoints():
    """Test main API endpoints"""
    base_url = "http://localhost:8000"
    
    print(f"\n🧪 Testing API endpoints at {base_url}")
    
    # Test health endpoint
    test_service("API Health", f"{base_url}/health")
    
    # Test API docs
    test_service("API Docs", f"{base_url}/api/docs")
    
    # Test auth endpoints (should return method not allowed for GET)
    try:
        response = requests.get(f"{base_url}/api/v1/auth/register", timeout=5)
        if response.status_code == 405:  # Method not allowed
            print("✅ Auth endpoints: Available")
        else:
            print(f"⚠️  Auth endpoints: Unexpected status {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Auth endpoints: Not responding ({e})")

def main():
    print("🚀 Gainz Trackerz API Test")
    print("=" * 40)
    
    services = [
        ("Main API", "http://localhost:8000/health"),
        ("ML Service", "http://localhost:5000/health"),
        ("Food Service", "http://localhost:5001/health"),
        ("Workout Service", "http://localhost:5002/health"),
    ]
    
    print("🔍 Testing service health endpoints...")
    all_healthy = True
    
    for name, url in services:
        if not test_service(name, url):
            all_healthy = False
        time.sleep(0.5)  # Small delay between requests
    
    if all_healthy:
        test_api_endpoints()
        print("\n🎉 All services are running successfully!")
        print("\nNext steps:")
        print("1. Open http://localhost:8000/api/docs to explore the API")
        print("2. Test food search: http://localhost:5001/api/search?query=chicken")
        print("3. Test ML service: http://localhost:5000/health")
        print("4. Access MinIO console: http://localhost:9001 (admin/admin)")
    else:
        print("\n⚠️  Some services are not responding. Check Docker logs:")
        print("   docker compose logs -f")

if __name__ == "__main__":
    main()