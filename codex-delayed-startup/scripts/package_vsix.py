"""Build and verify a local VSIX using only the Python standard library."""
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
FILES = ["package.json", "extension.js", "startup.js", "README.md", "LICENSE"]
manifest = f'''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="{package['name']}" Version="{package['version']}" Publisher="{package['publisher']}"/>
    <DisplayName>{package['displayName']}</DisplayName>
    <Description xml:space="preserve">{package['description']}</Description>
    <Tags>codex,startup</Tags><Categories>Other</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="{package['engines']['vscode']}"/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui"/>
      <Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/>
    </Properties>
    <License>extension/LICENSE</License>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true"/>
  </Assets>
</PackageManifest>
'''
content_types = '''<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json"/>
  <Default Extension="js" ContentType="application/javascript"/>
  <Default Extension="md" ContentType="text/markdown"/>
  <Default Extension="vsixmanifest" ContentType="text/xml"/>
  <Override PartName="/extension/LICENSE" ContentType="text/plain"/>
</Types>
'''
out = ROOT / "dist" / f"{package['name']}-{package['version']}.vsix"
out.parent.mkdir(exist_ok=True)
with ZipFile(out, "w", ZIP_DEFLATED) as archive:
    archive.writestr("extension.vsixmanifest", manifest)
    archive.writestr("[Content_Types].xml", content_types)
    for filename in FILES:
        archive.write(ROOT / filename, f"extension/{filename}")

with ZipFile(out) as archive:
    assert archive.testzip() is None
    assert set(archive.namelist()) == {
        "extension.vsixmanifest", "[Content_Types].xml",
        *(f"extension/{name}" for name in FILES)
    }
    xml = ET.fromstring(archive.read("extension.vsixmanifest"))
    ET.fromstring(archive.read("[Content_Types].xml"))
    ns = {"v": "http://schemas.microsoft.com/developer/vsx-schema/2011"}
    identity = xml.find("v:Metadata/v:Identity", ns)
    assert identity.attrib["Version"] == package["version"]
    assert identity.attrib["Publisher"] == package["publisher"]
    for asset in xml.findall("v:Assets/v:Asset", ns):
        assert asset.attrib["Path"] in archive.namelist()
    for filename in FILES:
        assert archive.read(f"extension/{filename}") == (ROOT / filename).read_bytes()
digest = hashlib.sha256(out.read_bytes()).hexdigest()
out.with_suffix(".vsix.sha256").write_text(f"{digest}  {out.name}\n", encoding="ascii")
print(f"Verified VSIX: {out}\nSHA256: {digest}")
