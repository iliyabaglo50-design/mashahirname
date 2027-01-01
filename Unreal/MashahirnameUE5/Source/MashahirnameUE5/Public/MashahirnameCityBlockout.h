#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "MashahirnameCityBlockout.generated.h"

UCLASS()
class MASHAHIRNAMEUE5_API AMashahirnameCityBlockout : public AActor
{
    GENERATED_BODY()

public:
    AMashahirnameCityBlockout();

protected:
    virtual void BeginPlay() override;

private:
    UPROPERTY()
    TObjectPtr<USceneComponent> SceneRoot;

    UPROPERTY()
    TObjectPtr<UStaticMesh> CubeMesh;

    UPROPERTY()
    TObjectPtr<UMaterialInterface> BaseMaterial;

    UStaticMeshComponent* AddBlock(const FVector& Location, const FVector& Scale,
        const FLinearColor& Tint, const FRotator& Rotation = FRotator::ZeroRotator);
    void BuildCityBlockout();
};