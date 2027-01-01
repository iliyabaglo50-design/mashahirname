using UnrealBuildTool;
using System.Collections.Generic;

public class MashahirnameUE5Target : TargetRules
{
    public MashahirnameUE5Target(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_4;
        ExtraModuleNames.Add("MashahirnameUE5");
    }
}