#include "MashahirnameCityBlockout.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInterface.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

AMashahirnameCityBlockout::AMashahirnameCityBlockout()
{
    PrimaryActorTick.bCanEverTick = false;

    SceneRoot = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    SetRootComponent(SceneRoot);

    static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(
        TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (CubeAsset.Succeeded())
    {
        CubeMesh = CubeAsset.Object;
    }

    static ConstructorHelpers::FObjectFinder<UMaterialInterface> MaterialAsset(
        TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if (MaterialAsset.Succeeded())
    {
        BaseMaterial = MaterialAsset.Object;
    }
}

void AMashahirnameCityBlockout::BeginPlay()
{
    Super::BeginPlay();
    BuildCityBlockout();
}

UStaticMeshComponent* AMashahirnameCityBlockout::AddBlock(
    const FVector& Location, const FVector& Scale, const FLinearColor& Tint,
    const FRotator& Rotation)
{
    if (!CubeMesh) return nullptr;

    UStaticMeshComponent* Mesh = NewObject<UStaticMeshComponent>(this);
    Mesh->SetStaticMesh(CubeMesh);
    Mesh->SetMobility(EComponentMobility::Static);
    Mesh->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
    Mesh->SetCollisionProfileName(TEXT("BlockAll"));
    Mesh->SetupAttachment(SceneRoot);
    Mesh->SetRelativeLocation(Location);
    Mesh->SetRelativeRotation(Rotation);
    Mesh->SetRelativeScale3D(Scale);
    Mesh->RegisterComponent();

    if (BaseMaterial)
    {
        UMaterialInstanceDynamic* DynamicMaterial =
            UMaterialInstanceDynamic::Create(BaseMaterial, Mesh);
        DynamicMaterial->SetVectorParameterValue(TEXT("Color"), Tint);
        DynamicMaterial->SetVectorParameterValue(TEXT("BaseColor"), Tint);
        Mesh->SetMaterial(0, DynamicMaterial);
    }
    return Mesh;
}

void AMashahirnameCityBlockout::BuildCityBlockout()
{
    // The dimensions are centimetres. This is a navigable greybox, not final art.
    const FLinearColor Sand(0.58f, 0.39f, 0.23f, 1.0f);
    const FLinearColor LightStone(0.76f, 0.62f, 0.43f, 1.0f);
    const FLinearColor DarkStone(0.34f, 0.25f, 0.17f, 1.0f);
    const FLinearColor Roof(0.28f, 0.16f, 0.12f, 1.0f);

    AddBlock(FVector(0, 0, -65), FVector(28, 24, 0.5f), Sand);
    AddBlock(FVector(0, 0, -20), FVector(8, 24, 0.12f), DarkStone); // central street
    AddBlock(FVector(0, 0, -19), FVector(8, 3, 0.04f), LightStone); // square paving

    // Building masses on both sides leave a wide, continuous walking corridor.
    for (int32 Side : { -1, 1 })
    {
        for (int32 Index = 0; Index < 4; ++Index)
        {
            const float Y = -1350.0f + Index * 900.0f;
            const float X = Side * 1250.0f;
            const float Height = 520.0f + (Index % 2) * 130.0f;

            AddBlock(FVector(X, Y, Height * 0.5f - 20.0f),
                FVector(8.0f, 5.8f, Height / 100.0f), LightStone);
            AddBlock(FVector(X, Y, Height + 5.0f),
                FVector(8.5f, 6.2f, 0.18f), Roof);

            // Recessed-looking dark openings are simple visual placeholders.
            for (int32 Floor = 0; Floor < 2; ++Floor)
            {
                for (int32 Bay = -1; Bay <= 1; ++Bay)
                {
                    AddBlock(FVector(X - Side * 405.0f,
                        Y + Bay * 260.0f, 145.0f + Floor * 235.0f),
                        FVector(0.08f, 0.72f, 1.0f), DarkStone);
                }
            }
        }
    }

    // A small landmark tower anchors the end of the street.
    AddBlock(FVector(0, 2050, 360), FVector(2.8f, 2.8f, 7.2f), Sand);
    AddBlock(FVector(0, 2050, 740), FVector(3.2f, 3.2f, 0.35f), Roof);
    AddBlock(FVector(0, 2050, 900), FVector(1.8f, 1.8f, 1.2f), LightStone);

    // Low market stalls and courtyard details.
    for (int32 Index = 0; Index < 5; ++Index)
    {
        const float Y = -900.0f + Index * 430.0f;
        AddBlock(FVector(-520, Y, 95), FVector(2.1f, 1.5f, 0.95f), DarkStone);
        AddBlock(FVector(-520, Y, 205), FVector(2.4f, 1.8f, 0.16f), Roof);
        AddBlock(FVector(520, Y + 160, 95), FVector(2.0f, 1.4f, 0.95f), Sand);
        AddBlock(FVector(520, Y + 160, 205), FVector(2.3f, 1.7f, 0.16f), Roof);
    }
}