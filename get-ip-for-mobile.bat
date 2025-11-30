@echo off
echo 🔍 Finding your computer's IP address for mobile device connection...
echo.

echo Your computer's IP addresses:
ipconfig | findstr /i "IPv4"

echo.
echo 📱 For physical Android device:
echo Update this file: frontend\src\services\api.js
echo Change: http://10.0.2.2:5000
echo To: http://YOUR_IP_ADDRESS:5000
echo.

echo 💻 For Android emulator:
echo Keep: http://10.0.2.2:5000
echo.

echo Make sure your backend is running on: http://localhost:5000
echo.
pause