<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<style>
    body { font-family: 'DejaVu Sans', sans-serif; font-size: 13px; color: #222; line-height: 1.65; }
    h1 { text-align: center; font-size: 18px; text-transform: uppercase; margin-bottom: 4px; }
    .sub { text-align: center; color: #555; margin-bottom: 18px; }
    .box { border: 1px solid #d5c7bb; padding: 16px; border-radius: 6px; white-space: pre-wrap; }
</style>
</head>
<body>
    <h1>NỘI QUY KHU TRỌ & KIOT</h1>
    <div class="sub">{{ $building->name }} — {{ $building->address }}</div>
    <div class="box">{{ $building->rules_content ?: 'Chưa cập nhật nội quy.' }}</div>
</body>
</html>
