#!/usr/bin/env bash
# PhishGuard Nexus - Test Script
# Run this to validate the entire system

echo "🛡️ PhishGuard Nexus - System Test"
echo "================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if backend is running
echo -n "✓ Checking backend server... "
RESPONSE=$(curl -s http://localhost:5000/health)
if [ $? -eq 0 ]; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}FAILED${NC}"
    echo "  Start backend with: cd backend && npm start"
fi

# Test analysis endpoint
echo -n "✓ Testing analysis endpoint... "
RESPONSE=$(curl -s -X POST http://localhost:5000/api/test/analyze-sample \
  -H "Content-Type: application/json" \
  -d '{"type":"phishing"}' | grep -q "riskScore" && echo "ok" || echo "fail")

if [ "$RESPONSE" = "ok" ]; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}FAILED${NC}"
fi

# Test stats endpoint
echo -n "✓ Testing statistics endpoint... "
RESPONSE=$(curl -s http://localhost:5000/api/stats | grep -q "totalThreats" && echo "ok" || echo "fail")

if [ "$RESPONSE" = "ok" ]; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}FAILED${NC}"
fi

# Test campaigns endpoint
echo -n "✓ Testing campaigns endpoint... "
RESPONSE=$(curl -s http://localhost:5000/api/campaigns | grep -q "campaigns" && echo "ok" || echo "fail")

if [ "$RESPONSE" = "ok" ]; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}FAILED${NC}"
fi

# Test predictions endpoint
echo -n "✓ Testing predictions endpoint... "
RESPONSE=$(curl -s http://localhost:5000/api/predictions | grep -q "threatTrend" && echo "ok" || echo "fail")

if [ "$RESPONSE" = "ok" ]; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}FAILED${NC}"
fi

# Check dashboard
echo -n "✓ Checking dashboard... "
RESPONSE=$(curl -s http://localhost:3000 | grep -q "PhishGuard" && echo "ok" || echo "fail")

if [ "$RESPONSE" = "ok" ]; then
    echo -e "${GREEN}OK${NC}"
else
    echo -e "${RED}FAILED (make sure dashboard is running)${NC}"
fi

echo ""
echo "================================"
echo -e "${GREEN}✅ System test complete!${NC}"
echo ""
echo "API Endpoints tested:"
echo "  - http://localhost:5000/health"
echo "  - http://localhost:5000/api/test/analyze-sample"
echo "  - http://localhost:5000/api/stats"
echo "  - http://localhost:5000/api/campaigns"
echo "  - http://localhost:5000/api/predictions"
echo ""
echo "Next steps:"
echo "  1. Open http://localhost:3000 in your browser"
echo "  2. Load extension from chrome://extensions/"
echo "  3. Test threat analysis"
